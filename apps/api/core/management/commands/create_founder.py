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
        password_mode = parser.add_mutually_exclusive_group()
        password_mode.add_argument("--password-stdin", action="store_true")
        password_mode.add_argument(
            "--print-password-hash",
            action="store_true",
            help="Print a hash for first-founder bootstrap without saving an account.",
        )

    def handle(self, *args, **options):
        import re
        import sys

        username = options["username"].lower()
        if not re.fullmatch("[a-z0-9_-]{1,60}", username) or (
            not options["print_password_hash"]
            and User.objects.filter(username=username).exists()
        ):
            raise CommandError("Enter an unused founder username.")
        password = (
            sys.stdin.readline().rstrip("\r\n")
            if options["password_stdin"]
            else getpass("Password: ")
        )
        if options["print_password_hash"] and password != getpass("Confirm password: "):
            raise CommandError("Passwords did not match.")
        user = User(username=username, first_name=options["name"], platform_admin=True)
        try:
            validate_password(password, user)
        except ValidationError as error:
            raise CommandError(" ".join(error.messages)) from error
        user.set_password(password)
        if options["print_password_hash"]:
            self.stdout.write(user.password)
            return
        user.save()
        self.stdout.write(self.style.SUCCESS("Platform founder created."))
