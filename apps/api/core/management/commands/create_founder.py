from getpass import getpass

from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.core.management.base import BaseCommand, CommandError
from core.models import User


class Command(BaseCommand):
    help = "Create a platform founder independently of Django staff and superuser privileges."

    def add_arguments(self, parser):
        parser.add_argument("username")
        parser.add_argument("--name", default="Studio founder")
        parser.add_argument("--password-stdin", action="store_true")

    def handle(self, *args, **options):
        import re
        import sys

        username = options["username"].lower()
        if (
            not re.fullmatch("[a-z0-9_-]{1,60}", username)
            or User.objects.filter(username=username).exists()
        ):
            raise CommandError("Enter an unused founder username.")
        password = (
            sys.stdin.readline().rstrip("\r\n")
            if options["password_stdin"]
            else getpass("Password: ")
        )
        user = User(username=username, first_name=options["name"], platform_admin=True)
        try:
            validate_password(password, user)
        except ValidationError as error:
            raise CommandError(" ".join(error.messages)) from error
        user.set_password(password)
        user.save()
        self.stdout.write(self.style.SUCCESS("Platform founder created."))
