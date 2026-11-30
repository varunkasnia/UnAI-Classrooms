import os
import re

from django.conf import settings
from django.contrib.auth.hashers import get_hasher, identify_hasher
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError

from core.models import User


class Command(BaseCommand):
    help = (
        "Apply migrations and prepare an isolated Render demo before Gunicorn starts."
    )

    def handle(self, *args, **options):
        if not settings.HOSTED:
            raise CommandError("This start command requires hosted settings.")

        call_command("migrate", interactive=False, stdout=self.stdout)
        call_command("seed_catalog", stdout=self.stdout)

        encoded = os.environ.get("PRACTICX_FIRST_FOUNDER_PASSWORD_HASH")
        if not encoded or User.objects.filter(platform_admin=True).exists():
            return

        username = os.environ.get("PRACTICX_FIRST_FOUNDER_USERNAME", "founder")
        if not re.fullmatch(r"[a-z0-9_-]{1,60}", username):
            raise CommandError("Use a valid first-founder username.")
        try:
            if (
                len(encoded) > 128
                or identify_hasher(encoded).algorithm != get_hasher().algorithm
            ):
                raise ValueError
            get_hasher().decode(encoded)
        except (ValueError, TypeError, AssertionError) as exc:
            raise CommandError(
                "Generate a Django password hash with create_founder --print-password-hash."
            ) from exc

        founder, _ = User.objects.get_or_create(
            username=username,
            defaults={
                "first_name": "Studio founder",
                "platform_admin": True,
                "password": encoded,
            },
        )
        if not founder.platform_admin:
            raise CommandError(
                "The requested first-founder username is already in use."
            )

        self.stdout.write(
            self.style.SUCCESS(
                "First founder is ready. Remove the bootstrap variables."
            )
        )
