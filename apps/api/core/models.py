import uuid
from django.contrib.auth.models import AbstractUser
from django.db import models


class Record(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        abstract = True


class User(AbstractUser):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    platform_admin = models.BooleanField(default=False)
    preferences = models.JSONField(default=dict)


class Institution(Record):
    slug = models.SlugField(unique=True)
    name = models.CharField(max_length=120)


class Department(Record):
    institution = models.ForeignKey(Institution, on_delete=models.PROTECT)
    name = models.CharField(max_length=100)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["institution", "name"], name="unique_department_name"
            )
        ]


class Cohort(Record):
    institution = models.ForeignKey(Institution, on_delete=models.PROTECT)
    department = models.ForeignKey(Department, on_delete=models.PROTECT)
    name = models.CharField(max_length=100)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["department", "name"], name="unique_cohort_name"
            )
        ]


class Membership(Record):
    class Role(models.TextChoices):
        DEAN = "dean"
        TEACHER = "teacher"
        STUDENT = "student"

    institution = models.ForeignKey(Institution, on_delete=models.PROTECT)
    user = models.OneToOneField(User, on_delete=models.PROTECT)
    role = models.CharField(max_length=10, choices=Role)
    handle = models.SlugField(max_length=60)
    cohort = models.ForeignKey(Cohort, null=True, blank=True, on_delete=models.PROTECT)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["institution", "handle"], name="unique_institution_handle"
            )
        ]
        indexes = [models.Index(fields=["institution", "role"])]


class TeacherAssignment(Record):
    teacher = models.ForeignKey(Membership, on_delete=models.PROTECT)
    cohort = models.ForeignKey(
        Cohort, on_delete=models.PROTECT, related_name="teaching"
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["teacher", "cohort"], name="unique_teacher_assignment"
            )
        ]


class Course(Record):
    slug = models.SlugField(unique=True)
    title = models.CharField(max_length=120)


class CourseVersion(Record):
    course = models.ForeignKey(
        Course, on_delete=models.PROTECT, related_name="versions"
    )
    number = models.PositiveIntegerField()
    status = models.CharField(
        max_length=12,
        choices=[
            (status, status) for status in ["draft", "review", "published", "archived"]
        ],
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["course", "number"], name="unique_course_version"
            ),
            models.UniqueConstraint(
                fields=["course"],
                condition=models.Q(status="published"),
                name="one_published_version",
            ),
        ]


class Chapter(Record):
    version = models.ForeignKey(
        CourseVersion, on_delete=models.PROTECT, related_name="chapters"
    )
    number = models.PositiveSmallIntegerField()
    title = models.CharField(max_length=120)
    description = models.TextField()
    content = models.JSONField(default=dict)
    active = models.BooleanField(default=False)

    class Meta:
        ordering = ["number"]
        constraints = [
            models.UniqueConstraint(
                fields=["version", "number"], name="unique_chapter_number"
            )
        ]


class InstitutionEntitlement(Record):
    institution = models.ForeignKey(Institution, on_delete=models.PROTECT)
    course = models.ForeignKey(Course, on_delete=models.PROTECT)
    seats = models.PositiveIntegerField(default=50)
    active = models.BooleanField(default=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["institution", "course"], name="unique_entitlement"
            )
        ]


class Subscription(Record):
    institution = models.OneToOneField(Institution, on_delete=models.PROTECT)
    plan = models.CharField(max_length=70, default="Pilot")
    renewal = models.DateField(null=True)
    active = models.BooleanField(default=True)


class CourseAssignment(Record):
    cohort = models.OneToOneField(Cohort, on_delete=models.PROTECT)
    version = models.ForeignKey(CourseVersion, on_delete=models.PROTECT)


class Enrollment(Record):
    student = models.ForeignKey(Membership, on_delete=models.PROTECT)
    version = models.ForeignKey(CourseVersion, on_delete=models.PROTECT)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["student", "version"], name="unique_enrollment"
            )
        ]


class ChapterProgress(Record):
    enrollment = models.ForeignKey(Enrollment, on_delete=models.PROTECT)
    chapter = models.ForeignKey(Chapter, on_delete=models.PROTECT)
    read = models.BooleanField(default=False)
    bookmark = models.BooleanField(default=False)
    notes = models.TextField(blank=True)
    resume = models.PositiveSmallIntegerField(default=0)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["enrollment", "chapter"], name="unique_chapter_progress"
            )
        ]


class QuizAttempt(Record):
    enrollment = models.ForeignKey(Enrollment, on_delete=models.PROTECT)
    chapter = models.ForeignKey(Chapter, on_delete=models.PROTECT)
    answers = models.JSONField()
    correct = models.PositiveSmallIntegerField()
    total = models.PositiveSmallIntegerField()


class ExperimentDraft(Record):
    enrollment = models.OneToOneField(Enrollment, on_delete=models.PROTECT)
    scene = models.JSONField()
    revision = models.PositiveIntegerField(default=1)


class ExperimentAttempt(Record):
    enrollment = models.ForeignKey(Enrollment, on_delete=models.PROTECT)
    request_id = models.UUIDField()
    engine = models.CharField(max_length=24)
    rubric = models.PositiveIntegerField(default=1)
    inputs = models.JSONField()
    results = models.JSONField()
    score = models.PositiveSmallIntegerField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["enrollment", "request_id"], name="unique_attempt_request"
            )
        ]


class Grade(Record):
    attempt = models.ForeignKey(
        ExperimentAttempt, on_delete=models.PROTECT, related_name="reviews"
    )
    reviewer = models.ForeignKey(Membership, on_delete=models.PROTECT)
    score = models.PositiveSmallIntegerField()
    feedback = models.TextField()
    reason = models.TextField()


class Invitation(Record):
    membership = models.ForeignKey(Membership, on_delete=models.PROTECT)
    digest = models.CharField(max_length=64, unique=True)
    expires = models.DateTimeField()
    used = models.DateTimeField(null=True)
    revoked = models.DateTimeField(null=True)
    recovery = models.BooleanField(default=False)


class ImportJob(Record):
    actor = models.ForeignKey(Membership, on_delete=models.PROTECT)
    cohort = models.ForeignKey(Cohort, on_delete=models.PROTECT)
    rows = models.JSONField()
    errors = models.JSONField()
    committed = models.DateTimeField(null=True)


class AuditEvent(Record):
    institution = models.ForeignKey(Institution, null=True, on_delete=models.PROTECT)
    actor = models.ForeignKey(User, null=True, on_delete=models.SET_NULL)
    action = models.CharField(max_length=60)
    target = models.UUIDField(null=True)

    class Meta:
        ordering = ["-created"]
        indexes = [models.Index(fields=["institution", "-created"])]


class DemoRequest(Record):
    institution = models.CharField(max_length=120)
    email = models.EmailField()
    message = models.TextField(blank=True)
