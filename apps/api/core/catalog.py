import json
from django.conf import settings
from django.db import transaction
from rest_framework.exceptions import ValidationError
from .models import Chapter, Course, CourseVersion


def records():
    return json.loads((settings.ROOT / "packages/curriculum/chapters.json").read_text())


@transaction.atomic
def install_catalog():
    course, _ = Course.objects.get_or_create(
        slug="robotics-engineering", defaults={"title": "Robotics Engineering"}
    )
    version, created = CourseVersion.objects.get_or_create(
        course=course, number=1, defaults={"status": "published"}
    )
    if created:
        for record in records():
            content = {
                k: v
                for k, v in record.items()
                if k not in {"number", "title", "description", "status"}
            }
            Chapter.objects.create(
                version=version,
                number=record["number"],
                title=record["title"],
                description=record["description"],
                active=record["status"] == "active",
                content=content,
            )
    return course
