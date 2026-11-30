import sys
from getpass import getpass

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from core.models import (
    Cohort,
    CourseAssignment,
    CourseVersion,
    Department,
    Enrollment,
    Institution,
    InstitutionEntitlement,
    Membership,
    Subscription,
    TeacherAssignment,
    User,
)

SLUG = "practicx-qa"
ROLES = ("founder", "dean", "teacher", "student")


class Command(BaseCommand):
    help = "Create the local QA logins on an isolated staging database using hidden prompts."

    def add_arguments(self, parser):
        parser.add_argument("--staging", action="store_true")

    def handle(self, *args, **options):
        if not options["staging"] or not sys.stdin.isatty():
            raise CommandError(
                "Use --staging from an interactive terminal on a QA database."
            )

        passwords = {}
        users = {}
        for role in ROLES:
            handle = f"qa-{role}"
            users[role] = User(
                username=handle if role == "founder" else f"{SLUG}:{handle}",
                first_name=f"QA {role.title()}",
                platform_admin=role == "founder",
            )
        names = [user.username for user in users.values()]
        if (
            Institution.objects.filter(slug=SLUG).exists()
            or User.objects.filter(username__in=names).exists()
        ):
            raise CommandError(
                "A QA record already exists. Existing passwords were preserved."
            )

        version = CourseVersion.objects.filter(
            course__slug="robotics-engineering", status="published"
        ).first()
        if version is None:
            raise CommandError(
                "Install the published curriculum before creating test accounts."
            )

        for role, user in users.items():
            password = getpass(f"Password for qa-{role}: ")
            if not password:
                raise CommandError("Enter each password. No accounts were created.")
            try:
                validate_password(password, user)
            except ValidationError as exc:
                raise CommandError(" ".join(exc.messages)) from exc
            passwords[role] = password
        if len(set(passwords.values())) != len(ROLES):
            raise CommandError("Use a distinct password for each account.")

        with transaction.atomic():
            institution = Institution.objects.create(
                slug=SLUG, name="PracticX QA Institute"
            )
            department = Department.objects.create(
                institution=institution, name="Robotics Engineering"
            )
            cohort = Cohort.objects.create(
                institution=institution, department=department, name="QA Batch"
            )
            InstitutionEntitlement.objects.create(
                institution=institution, course=version.course
            )
            Subscription.objects.create(institution=institution, plan="QA Pilot")
            CourseAssignment.objects.create(cohort=cohort, version=version)
            for role, user in users.items():
                user.set_password(passwords[role])
                user.save()
                if role == "founder":
                    continue
                member = Membership.objects.create(
                    institution=institution,
                    user=user,
                    role=role,
                    handle=f"qa-{role}",
                    cohort=cohort if role == "student" else None,
                )
                if role == "teacher":
                    TeacherAssignment.objects.create(teacher=member, cohort=cohort)
                if role == "student":
                    Enrollment.objects.create(student=member, version=version)
        self.stdout.write(
            self.style.SUCCESS("Created four QA accounts. No passwords were printed.")
        )
