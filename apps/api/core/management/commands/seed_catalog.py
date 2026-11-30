from django.core.management.base import BaseCommand
from core.catalog import install_catalog


class Command(BaseCommand):
    help = "Install the initial Robotics Engineering curriculum."

    def handle(self, *args, **options):
        self.stdout.write(install_catalog().title)
