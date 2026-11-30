import secrets
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from core.catalog import install_catalog
from core.models import (
    Cohort,
    CourseAssignment,
    Department,
    Enrollment,
    Institution,
    InstitutionEntitlement,
    Membership,
    Subscription,
    TeacherAssignment,
    User,
)


class Command(BaseCommand):
    help = "Create a labeled two-institution local demo and print each new credential once."

    @transaction.atomic
    def handle(self, *args, **options):
        if settings.PRODUCTION:
            raise CommandError("Demo accounts are disabled in production.")
        course = install_catalog()
        version = course.versions.get(number=1)
        pending = []

        def account(username, name, **options):
            user, created = User.objects.get_or_create(
                username=username, defaults={"first_name": name, **options}
            )
            if created:
                password = secrets.token_urlsafe(18)
                user.set_password(password)
                user.save(update_fields=["password"])
                pending.append(f"{username}  {password}")
            return user

        account("founder", "Studio founder", platform_admin=True)
        for slug, name in [
            ("northfield", "Northfield Institute"),
            ("ridgeway", "Ridgeway College"),
        ]:
            institution, _ = Institution.objects.get_or_create(
                slug=slug, defaults={"name": name}
            )
            InstitutionEntitlement.objects.get_or_create(
                institution=institution, course=course
            )
            Subscription.objects.get_or_create(institution=institution)
            department, _ = Department.objects.get_or_create(
                institution=institution, name="Mechanical Engineering"
            )
            cohort, _ = Cohort.objects.get_or_create(
                institution=institution, department=department, name="Robotics Lab A"
            )
            CourseAssignment.objects.get_or_create(
                cohort=cohort, defaults={"version": version}
            )
            for role in ["dean", "teacher", "student"]:
                user = account(f"{slug}:{role}", f"{name.split()[0]} {role.title()}")
                member, _ = Membership.objects.get_or_create(
                    user=user,
                    defaults={
                        "institution": institution,
                        "handle": role,
                        "role": role,
                        "cohort": cohort if role == "student" else None,
                    },
                )
                if role == "teacher":
                    TeacherAssignment.objects.get_or_create(
                        teacher=member, cohort=cohort
                    )
                elif role == "student":
                    Enrollment.objects.get_or_create(student=member, version=version)
        transaction.on_commit(
            lambda: self.stdout.write(
                "\n".join(pending)
                or "Demo already exists. Existing passwords were preserved."
            )
        )
