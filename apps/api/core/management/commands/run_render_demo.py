import os
import sys

from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import connections


class Command(BaseCommand):
    help = "Prepare the Free Render database and start Gunicorn without shell quoting."

    def handle(self, *args, **options):
        try:
            port = int(os.environ.get("PORT", "10000"))
            if not 1 <= port <= 65535:
                raise ValueError
        except ValueError as exc:
            raise CommandError("PORT must be a valid TCP port.") from exc

        call_command("prepare_render_demo", stdout=self.stdout)
        connections.close_all()
        self.stdout.flush()
        os.execv(
            sys.executable,
            [
                sys.executable,
                "-m",
                "gunicorn",
                "config.wsgi:application",
                "--bind",
                f"0.0.0.0:{port}",
                "--workers",
                "1",
                "--threads",
                "2",
                "--timeout",
                "20",
                "--error-logfile",
                "-",
            ],
        )
