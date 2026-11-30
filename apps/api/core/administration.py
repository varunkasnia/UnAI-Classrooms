import csv
import io
import re
from xml.etree.ElementTree import ParseError
from zipfile import BadZipFile, ZipFile

from django.db import transaction
from django.db.models import Max
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import extend_schema
from openpyxl import load_workbook
from openpyxl.utils.exceptions import InvalidFileException
from rest_framework import serializers
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.parsers import MultiPartParser
from rest_framework.decorators import parser_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from .authentication import audit, issue_code, provision
from .catalog import records
from .learning import overview
from .models import (
    AuditEvent,
    Chapter,
    ChapterProgress,
    Cohort,
    Course,
    CourseAssignment,
    CourseVersion,
    DemoRequest,
    Department,
    Enrollment,
    ExperimentAttempt,
    Institution,
    InstitutionEntitlement,
    Membership,
    QuizAttempt,
    Subscription,
    TeacherAssignment,
)
from .policy import cohorts, membership, platform
from .schema import CatalogResponse
from .throttling import WriteRateThrottle


def values(query, *fields):
    return list(query.values(*fields)[:100])


class InstitutionInput(serializers.Serializer):
    name = serializers.CharField(max_length=120)
    slug = serializers.RegexField(r"^[a-z0-9-]+$", max_length=50)
    seats = serializers.IntegerField(min_value=1, max_value=10000)
    dean = serializers.CharField(max_length=100)
    handle = serializers.SlugField(max_length=60, default="dean")


@extend_schema(request=InstitutionInput, responses=dict)
@api_view(["GET", "POST"])
@transaction.atomic
def institutions(request):
    platform(request)
    if request.method == "GET":
        return Response(
            {
                "results": values(
                    Institution.objects.order_by("name"), "id", "name", "slug"
                )
            }
        )
    data = InstitutionInput(data=request.data)
    data.is_valid(raise_exception=True)
    d = data.validated_data
    institution, created = Institution.objects.get_or_create(
        slug=d["slug"], defaults={"name": d["name"]}
    )
    if not created:
        raise ValidationError("This institution slug is already in use.")
    course = get_object_or_404(Course, slug="robotics-engineering")
    InstitutionEntitlement.objects.create(
        institution=institution, course=course, seats=d["seats"]
    )
    Subscription.objects.create(institution=institution)
    member, code = provision(institution, d["dean"], d["handle"].lower(), "dean")
    audit(request, "institution.created", institution.pk, institution)
    audit(request, "account.invited", member.pk, institution)
    return Response(
        {
            "id": institution.pk,
            "code": code,
            "slug": institution.slug,
            "handle": member.handle,
        },
        status=201,
    )


class LicenseInput(serializers.Serializer):
    seats = serializers.IntegerField(min_value=1, max_value=10000)
    active = serializers.BooleanField()
    plan = serializers.CharField(max_length=70)
    renewal = serializers.DateField(allow_null=True, required=False)


@extend_schema(methods=["GET"], operation_id="get_institution_license", responses=dict)
@extend_schema(
    methods=["PATCH"],
    operation_id="update_institution_license",
    request=LicenseInput,
    responses=dict,
)
@api_view(["GET", "PATCH"])
@transaction.atomic
def license_record(request, pk):
    platform(request)
    institution = get_object_or_404(Institution, pk=pk)
    license = get_object_or_404(
        InstitutionEntitlement.objects.select_for_update(), institution=institution
    )
    subscription = get_object_or_404(Subscription, institution=institution)
    used = (
        Enrollment.objects.filter(
            student__institution=institution, student__user__is_active=True
        )
        .values("student")
        .distinct()
        .count()
    )
    if request.method == "PATCH":
        data = LicenseInput(data=request.data)
        data.is_valid(raise_exception=True)
        d = data.validated_data
        if d["seats"] < used:
            raise ValidationError("Seat limit cannot fall below active enrollment.")
        license.seats, license.active = d["seats"], d["active"]
        subscription.plan, subscription.renewal, subscription.active = (
            d["plan"],
            d.get("renewal"),
            d["active"],
        )
        license.save()
        subscription.save()
        audit(request, "license.updated", license.pk, institution)
    return Response(
        {
            "name": institution.name,
            "slug": institution.slug,
            "seats": license.seats,
            "active": license.active,
            "used": used,
            "plan": subscription.plan,
            "renewal": subscription.renewal,
        }
    )


class AdminInput(serializers.Serializer):
    action = serializers.ChoiceField(
        choices=[
            "department",
            "cohort",
            "teacher",
            "assign_teacher",
            "assign_course",
            "recover",
            "revoke_codes",
            "deactivate",
        ]
    )
    name = serializers.CharField(max_length=100, required=False)
    handle = serializers.SlugField(max_length=60, required=False)
    department = serializers.UUIDField(required=False)
    cohort = serializers.UUIDField(required=False)
    teacher = serializers.UUIDField(required=False)
    member = serializers.UUIDField(required=False)


def ensure_enrollments(cohort, version):
    assigned = Membership.objects.filter(
        institution=cohort.institution,
        cohort=cohort,
        role="student",
        user__is_active=True,
    )
    license = get_object_or_404(
        InstitutionEntitlement.objects.select_for_update(),
        institution=cohort.institution,
        course=version.course,
        active=True,
    )
    enrolled = Enrollment.objects.filter(
        student__institution=cohort.institution,
        student__user__is_active=True,
        version__course=version.course,
    )
    seats = enrolled.values("student").distinct().count()
    new = assigned.exclude(pk__in=enrolled.values("student"))
    if seats + new.count() > license.seats:
        raise ValidationError(
            "This assignment would exceed the institution seat limit."
        )
    for member in assigned.exclude(pk__in=enrolled.values("student")):
        Enrollment.objects.create(student=member, version=version)


@extend_schema(request=AdminInput, responses=dict)
@api_view(["GET", "POST"])
@transaction.atomic
def organization(request):
    member = membership(request, "dean", "teacher")
    scoped = cohorts(member)
    institution = member.institution
    if request.method == "GET":
        people = (
            Membership.objects.filter(institution=institution)
            .select_related("user")
            .order_by("role", "user__first_name")
        )
        if member.role == "teacher":
            people = people.filter(role="student", cohort__in=scoped)
        search = request.query_params.get("q", "")[:100].strip()
        if search:
            people = people.filter(user__first_name__icontains=search)
        return Response(
            {
                "institution": institution.name,
                "departments": values(
                    (
                        Department.objects.filter(institution=institution)
                        if member.role == "dean"
                        else Department.objects.filter(
                            pk__in=scoped.values("department")
                        )
                    ),
                    "id",
                    "name",
                ),
                "cohorts": values(scoped, "id", "name", "department_id"),
                "people": [
                    {
                        "id": p.id,
                        "name": p.user.first_name,
                        "role": p.role,
                        "handle": p.handle,
                        "cohort": p.cohort_id,
                        "active": p.user.is_active,
                    }
                    for p in people[:100]
                ],
                "teaching": values(
                    TeacherAssignment.objects.filter(cohort__in=scoped),
                    "teacher_id",
                    "cohort_id",
                ),
                "assigned": list(
                    CourseAssignment.objects.filter(cohort__in=scoped).values_list(
                        "cohort_id", flat=True
                    )[:100]
                ),
                "license": InstitutionEntitlement.objects.filter(
                    institution=institution
                )
                .values("active", "seats")
                .first(),
            }
        )
    data = AdminInput(data=request.data)
    data.is_valid(raise_exception=True)
    d = data.validated_data
    action = d["action"]
    institution = Institution.objects.select_for_update().get(pk=institution.pk)
    if action in {"recover", "revoke_codes", "deactivate"}:
        people = (
            Membership.objects.select_for_update()
            .filter(institution=institution)
            .exclude(role="dean")
        )
        if member.role == "teacher":
            people = people.filter(role="student", cohort__in=scoped)
        target = get_object_or_404(people, pk=d.get("member"))
        if action == "recover":
            if not target.user.is_active:
                raise ValidationError("The account is inactive.")
            audit(request, "account.recovery_issued", target.pk, institution)
            return Response(
                {
                    "code": issue_code(target, recovery=True),
                    "handle": target.handle,
                    "slug": institution.slug,
                }
            )
        from .models import Invitation

        Invitation.objects.filter(membership=target, used=None, revoked=None).update(
            revoked=timezone.now()
        )
        if action == "revoke_codes":
            audit(request, "account.codes_revoked", target.pk, institution)
            return Response({"id": target.pk})
        target.user.is_active = False
        target.user.set_unusable_password()
        target.user.save(update_fields=["is_active", "password"])
        audit(request, "account.deactivated", target.pk, institution)
        return Response({"id": target.pk})
    if action != "assign_course":
        membership(request, "dean")
    if action in {"department", "cohort", "teacher"} and not d.get("name"):
        raise ValidationError("Enter a name.")
    if action == "department":
        entry, _ = Department.objects.get_or_create(
            institution=institution, name=d["name"]
        )
    elif action == "cohort":
        department = get_object_or_404(
            Department, institution=institution, pk=d.get("department")
        )
        entry, _ = Cohort.objects.get_or_create(
            institution=institution, department=department, name=d["name"]
        )
    elif action == "teacher":
        if not d.get("handle"):
            raise ValidationError("Enter a username.")
        entry, code = provision(institution, d["name"], d["handle"].lower(), "teacher")
        audit(request, "account.invited", entry.pk, institution)
        return Response(
            {
                "id": entry.pk,
                "code": code,
                "handle": entry.handle,
                "slug": institution.slug,
            },
            status=201,
        )
    else:
        cohort = get_object_or_404(scoped, pk=d.get("cohort"))
        if action == "assign_teacher":
            teacher = get_object_or_404(
                Membership,
                institution=institution,
                role="teacher",
                pk=d.get("teacher"),
                user__is_active=True,
            )
            entry, _ = TeacherAssignment.objects.get_or_create(
                teacher=teacher, cohort=cohort
            )
        else:
            version = get_object_or_404(
                CourseVersion, course__slug="robotics-engineering", status="published"
            )
            ensure_enrollments(cohort, version)
            entry, _ = CourseAssignment.objects.update_or_create(
                cohort=cohort, defaults={"version": version}
            )
    audit(request, f"organization.{action}", entry.pk, institution)
    return Response({"id": entry.pk}, status=201)


def import_rows(file):
    if file.size > 250000:
        raise ValidationError("Import files must be under 250 KB.")
    try:
        if file.name.lower().endswith(".csv"):
            source = csv.reader(
                io.StringIO(file.read().decode("utf-8-sig")), strict=True
            )
            rows = [row for _, row in zip(range(202), source)]
        elif file.name.lower().endswith(".xlsx"):
            with ZipFile(file) as archive:
                entries = archive.infolist()
                if len(entries) > 100 or sum(e.file_size for e in entries) > 2_000_000:
                    raise ValidationError(
                        "Workbook expands beyond the import size limit."
                    )
            file.seek(0)
            if not file.read(2) == b"PK":
                raise ValidationError("Invalid workbook signature.")
            file.seek(0)
            with io.BytesIO(file.read()) as source:
                book = load_workbook(
                    source, read_only=True, data_only=False, keep_links=False
                )
                try:
                    if book.active.max_column and book.active.max_column > 24:
                        raise ValidationError("The workbook contains too many columns.")
                    rows = [
                        [
                            cell.value if cell.data_type != "f" else "=FORMULA"
                            for cell in row
                        ]
                        for row in book.active.iter_rows(
                            max_col=24, max_row=min(book.active.max_row or 202, 202)
                        )
                    ]
                finally:
                    book.close()
        else:
            raise ValidationError("Upload a CSV or XLSX file.")
    except (
        UnicodeError,
        csv.Error,
        BadZipFile,
        InvalidFileException,
        ValueError,
        KeyError,
        ParseError,
        AttributeError,
    ) as exc:
        raise ValidationError("The import file could not be read.") from exc
    if (
        not rows
        or list(rows[0][:2]) != ["username", "name"]
        or any(x not in ["", None] for x in rows[0][2:])
    ):
        raise ValidationError("Use the template columns username and name.")
    if len(rows) > 201 or len(rows) < 2:
        raise ValidationError("Include between 1 and 200 data rows.")
    return rows[1:]


class ImportUpload(serializers.Serializer):
    cohort = serializers.UUIDField()
    file = serializers.FileField()


@extend_schema(request=ImportUpload, responses=dict)
@api_view(["POST"])
@parser_classes([MultiPartParser])
@throttle_classes([ScopedRateThrottle])
def import_preview(request):
    member = membership(request, "teacher", "dean")
    data = ImportUpload(data=request.data)
    data.is_valid(raise_exception=True)
    cohort = get_object_or_404(cohorts(member), pk=data.validated_data["cohort"])
    rows = import_rows(data.validated_data["file"])
    parsed, errors = [], []
    seen = set()
    existing = set(
        Membership.objects.filter(institution=member.institution).values_list(
            "handle", flat=True
        )
    )
    for i, row in enumerate(rows, 2):
        handle, name = (
            str(value or "").strip() for value in (list(row) + [None, None])[:2]
        )
        handle = handle.lower()
        if (
            any(value not in ["", None] for value in row[2:])
            or not re.fullmatch(r"[a-z0-9_-]{1,60}", handle)
            or not 1 <= len(name) <= 100
            or name.startswith(("=", "+", "-", "@"))
        ):
            errors.append(
                {
                    "row": i,
                    "error": "Provide a valid username and name with no additional columns or formulas.",
                }
            )
        elif handle in seen or handle in existing:
            errors.append(
                {
                    "row": i,
                    "error": "Username already exists or is repeated in the file.",
                }
            )
        else:
            parsed.append({"handle": handle, "name": name})
        seen.add(handle)
    from .models import ImportJob

    job = ImportJob.objects.create(
        actor=member, cohort=cohort, rows=parsed, errors=errors
    )
    return Response({"id": job.pk, "rows": parsed, "errors": errors})


import_preview.cls.throttle_scope = "import"


@extend_schema(request=None, responses=dict)
@api_view(["POST"])
@transaction.atomic
def import_commit(request, pk):
    from .models import ImportJob

    member = membership(request, "teacher", "dean")
    Institution.objects.select_for_update().get(pk=member.institution_id)
    job = get_object_or_404(
        ImportJob.objects.select_for_update(),
        pk=pk,
        actor=member,
        cohort__in=cohorts(member),
    )
    if job.committed:
        return Response({"count": len(job.rows), "accounts": []})
    if job.errors or not job.rows:
        raise ValidationError("Correct the import errors before committing.")
    if (timezone.now() - job.created).total_seconds() > 3600:
        raise ValidationError("This import preview expired. Upload it again.")
    accounts = []
    for row in job.rows:
        _, code = provision(
            member.institution, row["name"], row["handle"], "student", job.cohort
        )
        accounts.append({"handle": row["handle"], "code": code})
    assignment = CourseAssignment.objects.filter(cohort=job.cohort).first()
    if assignment:
        ensure_enrollments(job.cohort, assignment.version)
    job.committed = timezone.now()
    job.save(update_fields=["committed"])
    audit(request, "roster.imported", job.pk, member.institution)
    return Response(
        {"count": len(accounts), "accounts": accounts, "slug": member.institution.slug}
    )


@extend_schema(responses={200: str})
@api_view(["GET"])
def template(request):
    membership(request, "teacher", "dean")
    response = HttpResponse(
        "username,name\nstudent01,Example Student\n", content_type="text/csv"
    )
    response["Content-Disposition"] = (
        'attachment; filename="practicx-import-template.csv"'
    )
    return response


def aggregate(member):
    result = []
    for cohort in cohorts(member).order_by("name")[:100]:
        enrolled = Enrollment.objects.filter(
            student__institution=member.institution,
            student__cohort=cohort,
            student__user__is_active=True,
        )
        readings = ChapterProgress.objects.filter(
            enrollment__in=enrolled, chapter__number=1, read=True
        ).values("enrollment")
        quizzes = QuizAttempt.objects.filter(
            enrollment__in=enrolled, chapter__number=1
        ).values("enrollment")
        verified = ExperimentAttempt.objects.filter(
            enrollment__in=enrolled, results__verified_pass=True
        ).values("enrollment")
        completion = ExperimentAttempt.objects.filter(
            enrollment__in=enrolled,
            results__correct__gte=5,
            results__collisions=0,
            results__overloads=0,
        ).values("enrollment")
        result.append(
            {
                "cohort": cohort.name,
                "enrolled": enrolled.count(),
                "read": enrolled.filter(pk__in=readings).count(),
                "completed": enrolled.filter(pk__in=readings)
                .filter(pk__in=quizzes)
                .filter(pk__in=completion)
                .count(),
                "mastery": enrolled.filter(pk__in=verified).count(),
            }
        )
    return result


@extend_schema(responses=dict)
@api_view(["GET"])
def analytics(request):
    member = membership(request, "dean", "teacher")
    return Response({"results": aggregate(member)})


def csv_safe(value):
    if isinstance(value, str) and value.lstrip().startswith(
        ("=", "+", "-", "@", "\t", "\r")
    ):
        return "'" + value
    return value


@extend_schema(responses={200: str})
@api_view(["GET"])
def analytics_export(request):
    member = membership(request, "dean", "teacher")
    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = (
        'attachment; filename="practicx-cohort-outcomes.csv"'
    )
    writer = csv.DictWriter(
        response, fieldnames=["cohort", "enrolled", "read", "completed", "mastery"]
    )
    writer.writeheader()
    writer.writerows(
        {k: csv_safe(v) for k, v in row.items()} for row in aggregate(member)
    )
    audit(request, "analytics.exported", institution=member.institution)
    return response


@extend_schema(responses=dict)
@api_view(["GET"])
def audit_log(request):
    if request.user.platform_admin:
        scoped = AuditEvent.objects.filter(
            institution=None
        ) | AuditEvent.objects.filter(
            action__in=["institution.created", "license.updated", "course.published"]
        )
    else:
        member = membership(request, "dean")
        scoped = AuditEvent.objects.filter(institution=member.institution)
    return Response({"results": values(scoped, "id", "action", "created", "target")})


class LessonSection(serializers.Serializer):
    title = serializers.CharField(max_length=150)
    body = serializers.ListField(
        child=serializers.CharField(max_length=4000), min_length=1, max_length=20
    )
    diagram = serializers.ChoiceField(
        choices=["cell-flow.svg", "frames.svg"], required=False
    )
    formula = serializers.CharField(max_length=600, required=False)
    example = serializers.CharField(max_length=4000, required=False)
    check = serializers.CharField(max_length=500, required=False)
    answer = serializers.CharField(max_length=2000, required=False)


class AuthorInput(serializers.Serializer):
    action = serializers.ChoiceField(
        choices=["draft", "save", "review", "reopen", "publish"]
    )
    number = serializers.IntegerField(min_value=1, max_value=15, required=False)
    title = serializers.CharField(max_length=120, required=False)
    description = serializers.CharField(max_length=2000, required=False)
    workshop = serializers.CharField(max_length=2000, required=False)
    acceptance = serializers.CharField(max_length=2000, required=False)
    objectives = serializers.ListField(
        child=serializers.CharField(max_length=300),
        min_length=1,
        max_length=10,
        required=False,
    )
    sections = LessonSection(
        many=True, allow_empty=False, max_length=20, required=False
    )


@extend_schema(request=AuthorInput, responses=dict)
@api_view(["GET", "POST"])
@transaction.atomic
def author(request):
    platform(request)
    course = get_object_or_404(
        Course.objects.select_for_update(), slug="robotics-engineering"
    )
    draft = course.versions.filter(status__in=["draft", "review"]).first()
    published = course.versions.get(status="published")
    if request.method == "POST":
        data = AuthorInput(data=request.data)
        data.is_valid(raise_exception=True)
        d = data.validated_data
        if d["action"] == "draft" and not draft:
            draft = CourseVersion.objects.create(
                course=course,
                number=course.versions.aggregate(value=Max("number"))["value"] + 1,
                status="draft",
            )
            Chapter.objects.bulk_create(
                [
                    Chapter(
                        version=draft,
                        number=c.number,
                        title=c.title,
                        description=c.description,
                        content=c.content,
                        active=c.active,
                    )
                    for c in published.chapters.all()
                ]
            )
        elif d["action"] == "save":
            if not draft or draft.status != "draft":
                raise ValidationError("Open an editable draft before saving.")
            entry = get_object_or_404(draft.chapters, number=d.get("number"))
            entry.title = d.get("title", entry.title)
            entry.description = d.get("description", entry.description)
            for key in ["workshop", "acceptance", "objectives"]:
                if key in d:
                    entry.content[key] = d[key]
            if "sections" in d:
                if not entry.active:
                    raise ValidationError(
                        "A planned chapter needs a validated workshop adapter before it can accept executable content."
                    )
                entry.content["sections"] = d["sections"]
            entry.save()
        elif d["action"] == "review":
            if not draft or draft.status != "draft":
                raise ValidationError("An editable draft is required.")
            if list(draft.chapters.values_list("number", flat=True)) != list(
                range(1, 16)
            ):
                raise ValidationError(
                    "A release must contain exactly 15 sequential chapters."
                )
            draft.status = "review"
            draft.save(update_fields=["status"])
        elif d["action"] == "reopen":
            if not draft or draft.status != "review":
                raise ValidationError("Only a reviewed draft can be reopened.")
            draft.status = "draft"
            draft.save(update_fields=["status"])
        elif d["action"] == "publish":
            if not draft or draft.status != "review":
                raise ValidationError("Send the draft to review before publishing.")
            published.status = "archived"
            published.save(update_fields=["status"])
            draft.status = "published"
            draft.save(update_fields=["status"])
            audit(request, "course.published", draft.pk)
            published, draft = draft, None
    chosen = draft or published
    return Response(
        {
            "status": chosen.status,
            "version": chosen.number,
            "chapters": [overview(c, full=True) for c in chosen.chapters.all()],
        }
    )


class DemoInput(serializers.Serializer):
    institution = serializers.CharField(max_length=120)
    email = serializers.EmailField()
    message = serializers.CharField(max_length=1500, allow_blank=True, required=False)


@extend_schema(methods=["GET"], responses=CatalogResponse)
@extend_schema(methods=["POST"], request=DemoInput, responses=dict)
@api_view(["GET", "POST"])
@permission_classes([AllowAny])
@throttle_classes([WriteRateThrottle])
def public_catalog(request):
    from rest_framework.authentication import SessionAuthentication

    if request.method == "POST":
        SessionAuthentication().enforce_csrf(request)
        data = DemoInput(data=request.data)
        data.is_valid(raise_exception=True)
        DemoRequest.objects.create(**data.validated_data)
        return Response({"received": True}, status=201)
    version = CourseVersion.objects.filter(
        course__slug="robotics-engineering", status="published"
    ).first()
    public = (
        [overview(c) for c in version.chapters.all()]
        if version
        else [
            {k: v for k, v in c.items() if k not in {"quiz", "sections", "glossary"}}
            for c in records()
        ]
    )
    return Response({"chapters": public})


public_catalog.cls.throttle_scope = "auth"


@extend_schema(responses=dict)
@api_view(["GET"])
def platform_overview(request):
    platform(request)
    institutions = Institution.objects.count()
    entitlements = InstitutionEntitlement.objects.filter(active=True).count()
    subscriptions = Subscription.objects.filter(active=True).count()
    demos = values(
        DemoRequest.objects.order_by("-created"),
        "id",
        "institution",
        "email",
        "message",
        "created",
    )
    audit(request, "platform.demo_requests_viewed")
    return Response(
        {
            "institutions": institutions,
            "entitlements": entitlements,
            "subscriptions": subscriptions,
            "demos": demos,
        }
    )


@extend_schema(responses={200: str})
@api_view(["GET"])
def roster_export(request):
    member = membership(request, "dean")
    people = (
        Membership.objects.filter(institution=member.institution)
        .select_related("user", "cohort")
        .order_by("id")
    )
    offset = serializers.IntegerField(min_value=0, max_value=1000000).run_validation(
        request.query_params.get("offset", 0)
    )
    response = HttpResponse(content_type="text/csv")
    response["Content-Disposition"] = (
        'attachment; filename="practicx-institution-roster.csv"'
    )
    writer = csv.writer(response)
    writer.writerow(["Username", "Name", "Role", "Batch", "Access active"])
    for row in people[offset : offset + 1000]:
        writer.writerow(
            [
                csv_safe(value)
                for value in (
                    row.handle,
                    row.user.first_name,
                    row.role,
                    row.cohort.name if row.cohort else "",
                    row.user.is_active,
                )
            ]
        )
    if people[offset + 1000 : offset + 1001].exists():
        response["Link"] = (
            f'</api/v1/organization/roster-export/?offset={offset+1000}>; rel="next"'
        )
    audit(request, "roster.exported", institution=member.institution)
    return response
