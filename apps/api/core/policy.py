from django.http import Http404
from rest_framework.exceptions import PermissionDenied
from .models import Cohort, Enrollment, ExperimentAttempt, InstitutionEntitlement


def membership(request, *roles):
    member = getattr(request.user, "membership", None)
    if member is None or (roles and member.role not in roles):
        raise PermissionDenied()
    return member


def platform(request):
    if not request.user.platform_admin:
        raise PermissionDenied()


def cohorts(member):
    scoped = Cohort.objects.filter(institution=member.institution)
    if member.role == "dean":
        return scoped
    if member.role == "teacher":
        return scoped.filter(teaching__teacher=member)
    return scoped.filter(pk=member.cohort_id)


def enrollment(request):
    member = membership(request, "student")
    entitled = InstitutionEntitlement.objects.filter(
        institution=member.institution, active=True
    ).values("course")
    record = (
        Enrollment.objects.select_related("version__course")
        .filter(student=member, version__course__in=entitled)
        .order_by("created")
        .first()
    )
    if record is None:
        raise Http404
    return record


def attempts(member):
    scoped = ExperimentAttempt.objects.select_related(
        "enrollment__student__user", "enrollment__version"
    )
    if member.role == "student":
        return scoped.filter(enrollment__student=member)
    return scoped.filter(
        enrollment__student__institution=member.institution,
        enrollment__student__cohort__in=cohorts(member),
    )
