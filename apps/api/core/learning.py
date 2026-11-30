import json
import subprocess
from statistics import mean

from django.conf import settings
from django.db import transaction
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from .authentication import audit
from .models import (
    Chapter,
    ChapterProgress,
    CourseVersion,
    ExperimentAttempt,
    ExperimentDraft,
    Grade,
    QuizAttempt,
)
from .policy import attempts, enrollment, membership
from .schema import (
    AttemptsPage,
    CourseResponse,
    DraftResponse,
    DraftWriteResponse,
    FullAttempt,
    QuizResult,
)


def overview(chapter, full=False):
    content = {
        k: v
        for k, v in chapter.content.items()
        if k not in {"sections", "quiz", "glossary"}
    }
    result = {
        "number": chapter.number,
        "title": chapter.title,
        "description": chapter.description,
        "status": "active" if chapter.active else "planned",
        **content,
    }
    if full and chapter.active:
        result.update(
            {
                "sections": chapter.content["sections"],
                "glossary": chapter.content.get("glossary", {}),
                "quiz": [
                    {"prompt": item["prompt"], "options": item["options"]}
                    for item in chapter.content.get("quiz", [])
                ],
            }
        )
    return result


@extend_schema(responses=CourseResponse)
@api_view(["GET"])
def course(request):
    record = enrollment(request)
    progress = {
        x.chapter.number: x
        for x in ChapterProgress.objects.filter(enrollment=record).select_related(
            "chapter"
        )
    }
    active = record.version.chapters.filter(active=True).values_list("id", flat=True)
    quizzed = set(
        QuizAttempt.objects.filter(
            enrollment=record, chapter_id__in=active
        ).values_list("chapter_id", flat=True)
    )
    verified = ExperimentAttempt.objects.filter(
        enrollment=record,
        results__correct__gte=5,
        results__collisions=0,
        results__overloads=0,
    ).exists()
    return Response(
        {
            "title": record.version.course.title,
            "version": record.version.number,
            "chapters": [
                {
                    **overview(chapter),
                    "read": bool(
                        progress.get(chapter.number) and progress[chapter.number].read
                    ),
                    "bookmark": bool(
                        progress.get(chapter.number)
                        and progress[chapter.number].bookmark
                    ),
                    "complete": bool(
                        chapter.active
                        and progress.get(chapter.number)
                        and progress[chapter.number].read
                        and chapter.pk in quizzed
                        and (chapter.number != 1 or verified)
                    ),
                }
                for chapter in record.version.chapters.all()
            ],
        }
    )


class ProgressInput(serializers.Serializer):
    read = serializers.BooleanField(required=False)
    bookmark = serializers.BooleanField(required=False)
    notes = serializers.CharField(max_length=8000, allow_blank=True, required=False)
    resume = serializers.IntegerField(min_value=0, max_value=100, required=False)


@extend_schema(request=ProgressInput, responses=dict)
@api_view(["GET", "PATCH"])
def chapter(request, number):
    record = enrollment(request)
    entry = get_object_or_404(record.version.chapters, number=number)
    prior = ChapterProgress.objects.filter(enrollment=record, chapter=entry).first()
    if request.method == "PATCH":
        get_object_or_404(record.version.chapters, pk=entry.pk, active=True)
        data = ProgressInput(data=request.data)
        data.is_valid(raise_exception=True)
        prior, _ = ChapterProgress.objects.update_or_create(
            enrollment=record, chapter=entry, defaults=data.validated_data
        )
    return Response(
        {
            **overview(entry, True),
            "progress": (
                {
                    "read": prior.read,
                    "bookmark": prior.bookmark,
                    "notes": prior.notes,
                    "resume": prior.resume,
                }
                if prior
                else {"read": False, "bookmark": False, "notes": "", "resume": 0}
            ),
        }
    )


class QuizInput(serializers.Serializer):
    answers = serializers.ListField(
        child=serializers.IntegerField(min_value=0, max_value=7), max_length=30
    )


@extend_schema(request=QuizInput, responses=QuizResult)
@api_view(["POST"])
def quiz(request, number):
    record = enrollment(request)
    entry = get_object_or_404(record.version.chapters, number=number, active=True)
    data = QuizInput(data=request.data)
    data.is_valid(raise_exception=True)
    answers = data.validated_data["answers"]
    questions = entry.content.get("quiz", [])
    if len(answers) != len(questions) or any(
        answer >= len(q["options"]) for answer, q in zip(answers, questions)
    ):
        raise ValidationError("Answer each question with a listed option.")
    result = [
        {"correct": a == q["answer"], "explanation": q["explanation"]}
        for a, q in zip(answers, questions)
    ]
    attempt = QuizAttempt.objects.create(
        enrollment=record,
        chapter=entry,
        answers=answers,
        correct=sum(row["correct"] for row in result),
        total=len(result),
    )
    return Response(
        {"correct": attempt.correct, "total": attempt.total, "result": result}
    )


class DraftInput(serializers.Serializer):
    scene = serializers.DictField()
    revision = serializers.IntegerField(min_value=0, max_value=1000000)


class ReplayInput(serializers.Serializer):
    scene = serializers.DictField()
    seed = serializers.IntegerField(min_value=1, max_value=4294967295)
    goal = serializers.ChoiceField(choices=[5, 10])
    ticks = serializers.IntegerField(min_value=1, max_value=21601)


class AttemptInput(ReplayInput):
    request_id = serializers.UUIDField()
    observations = serializers.CharField(max_length=4000, allow_blank=True)
    reflection = serializers.CharField(max_length=4000, allow_blank=True)


def replay(payload):
    raw = json.dumps(payload, allow_nan=False)
    if len(raw) > 24000:
        raise ValidationError("Scene payload exceeds the replay limit.")
    try:
        process = subprocess.run(
            [
                "node",
                "--disable-warning=ExperimentalWarning",
                "--experimental-strip-types",
                str(settings.ROOT / "packages/simulation/replay.mjs"),
            ],
            input=raw,
            text=True,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
            timeout=3,
            check=False,
        )
        result = json.loads(process.stdout)
    except (OSError, subprocess.TimeoutExpired, json.JSONDecodeError) as exc:
        raise APIException("Reference replay is unavailable.") from exc
    if process.returncode:
        raise ValidationError(result.get("error", "Invalid experiment."))
    return result


def workshop(request):
    record = enrollment(request)
    get_object_or_404(record.version.chapters, number=1, active=True)
    return record


@extend_schema(methods=["GET"], responses=DraftResponse)
@extend_schema(methods=["PUT"], request=DraftInput, responses=DraftWriteResponse)
@api_view(["GET", "PUT"])
@throttle_classes([ScopedRateThrottle])
def draft(request):
    record = workshop(request)
    if request.method == "GET":
        entry = ExperimentDraft.objects.filter(enrollment=record).first()
        return Response(
            {
                "scene": entry.scene if entry else None,
                "revision": entry.revision if entry else 0,
            }
        )
    data = DraftInput(data=request.data)
    data.is_valid(raise_exception=True)
    value = data.validated_data
    replay({"scene": value["scene"], "seed": 73, "goal": 5, "ticks": 1})
    with transaction.atomic():
        type(record).objects.select_for_update().get(pk=record.pk)
        entry = ExperimentDraft.objects.filter(enrollment=record).first()
        current = entry.revision if entry else 0
        if value["revision"] != current:
            if entry and entry.scene == value["scene"]:
                return Response({"revision": current})
            return Response(
                {
                    "detail": "A newer scene exists. Reload before overwriting.",
                    "revision": current,
                },
                status=409,
            )
        entry, _ = ExperimentDraft.objects.update_or_create(
            enrollment=record,
            defaults={"scene": value["scene"], "revision": current + 1},
        )
    return Response({"revision": entry.revision})


draft.cls.throttle_scope = "import"


def serialize_attempt(entry, detail=False):
    review = entry.reviews.order_by("-created").first()
    return {
        "id": entry.id,
        "created": entry.created,
        "student": entry.enrollment.student.user.first_name,
        "engine": entry.engine,
        "rubric": entry.rubric,
        "score": entry.score,
        "reviewed_score": review.score if review else None,
        "feedback": review.feedback if review else None,
        "results": (
            entry.results
            if detail
            else {k: entry.results[k] for k in ["correct", "goal", "phase", "fault"]}
        ),
        **({"inputs": entry.inputs} if detail else {}),
    }


@extend_schema(methods=["GET"], operation_id="list_experiments", responses=AttemptsPage)
@extend_schema(
    methods=["POST"],
    operation_id="submit_experiment",
    request=AttemptInput,
    responses={200: FullAttempt, 201: FullAttempt},
)
@api_view(["GET", "POST"])
@throttle_classes([ScopedRateThrottle])
def experiments(request):
    if request.method == "GET":
        member = membership(request, "student", "teacher")
        entries = attempts(member).order_by("-created")
        cursor = serializers.IntegerField(
            min_value=0, max_value=1000000
        ).run_validation(request.query_params.get("offset", 0))
        return Response(
            {
                "results": [
                    serialize_attempt(x) for x in entries[cursor : cursor + 30]
                ],
                "next": (
                    cursor + 30 if entries[cursor + 30 : cursor + 31].exists() else None
                ),
            }
        )
    record = workshop(request)
    data = AttemptInput(data=request.data)
    if set(request.data) - set(data.fields):
        raise ValidationError("A submission may contain experiment inputs only.")
    data.is_valid(raise_exception=True)
    values = data.validated_data
    payload = {key: values[key] for key in ["scene", "seed", "goal", "ticks"]}
    inputs = {
        **payload,
        "observations": values["observations"],
        "reflection": values["reflection"],
    }
    existing = ExperimentAttempt.objects.filter(
        enrollment=record, request_id=values["request_id"]
    ).first()
    if existing:
        if existing.inputs != inputs:
            return Response(
                {"detail": "That submission key is already in use."}, status=409
            )
        return Response(serialize_attempt(existing, True))
    result = replay(payload)
    threshold = 3.0 if result["goal"] == 5 else 1.25
    result["mean_cycle"] = mean(result["cycles"]) if result["cycles"] else None
    result["verified_pass"] = (
        result["correct"] >= (5 if result["goal"] == 5 else 9)
        and not result["collisions"]
        and not result["overloads"]
        and result["mean_cycle"] <= threshold
    )
    quiz_score = max(
        (
            attempt.correct / attempt.total
            for attempt in QuizAttempt.objects.filter(
                enrollment=record, chapter__number=1
            )
            if attempt.total
        ),
        default=0,
    )
    configuration = payload["scene"]["config"]
    rubric = {
        "assembly": 20 if not result["fault"].startswith("Missing connection") else 0,
        "configuration": 10 * int(configuration["payload"] <= configuration["rating"])
        + 10 * int(result["phase"] not in {"fault", "idle"}),
        "outcomes": round(25 * result["correct"] / result["goal"])
        + 10 * int(result["verified_pass"]),
        "observations": 8 * int(bool(values["observations"].strip()))
        + 7 * int(bool(values["reflection"].strip())),
        "quiz": round(10 * quiz_score),
    }
    result["rubric"] = rubric
    with transaction.atomic():
        entry, created = ExperimentAttempt.objects.get_or_create(
            enrollment=record,
            request_id=values["request_id"],
            defaults={
                "engine": "sorting-cell/1",
                "inputs": inputs,
                "results": result,
                "score": sum(rubric.values()),
            },
        )
        if entry.inputs != inputs:
            return Response(
                {"detail": "That submission key is already in use."}, status=409
            )
        if created:
            audit(request, "experiment.submitted", entry.pk, record.student.institution)
    return Response(serialize_attempt(entry, True), status=201 if created else 200)


experiments.cls.throttle_scope = "replay"


class GradeInput(serializers.Serializer):
    score = serializers.IntegerField(min_value=0, max_value=100)
    feedback = serializers.CharField(max_length=4000)
    reason = serializers.CharField(max_length=500)


@extend_schema(methods=["GET"], operation_id="get_experiment", responses=FullAttempt)
@extend_schema(
    methods=["POST"],
    operation_id="review_experiment",
    request=GradeInput,
    responses=FullAttempt,
)
@api_view(["GET", "POST"])
def experiment(request, pk):
    member = membership(request, "teacher", "student")
    entry = get_object_or_404(attempts(member), pk=pk)
    if request.method == "POST":
        membership(request, "teacher")
        data = GradeInput(data=request.data)
        data.is_valid(raise_exception=True)
        with transaction.atomic():
            Grade.objects.create(attempt=entry, reviewer=member, **data.validated_data)
            audit(request, "experiment.grade_override", entry.pk, member.institution)
    return Response(serialize_attempt(entry, True))


@extend_schema(responses={200: str})
@api_view(["GET"])
def report(request, pk):
    member = membership(request, "teacher", "student")
    entry = get_object_or_404(attempts(member), pk=pk)
    event_lines = "\n".join(
        f'{event["t"]:.3f}s  {event["message"]}' for event in entry.results["events"]
    )
    cycle_lines = "\n".join(
        f'{i+1:02} {"█"*round(length*10)} {length:.3f} s'
        for i, length in enumerate(entry.results["cycles"])
    )
    content = f"""PracticX | Industrial sorting cell

Aim
Commission the two-link sorting cell and record timing and faults.

Apparatus
SCARA-inspired planar arm, conveyor, photoelectric sensor, controller, drive, gripper and two bins.

Theory
x = L1 cos(q1) + L2 cos(q1+q2); y = L1 sin(q1) + L2 sin(q1+q2).
Engine: {entry.engine} | Rubric: {entry.rubric} | Seed: {entry.inputs['seed']}

Configuration
{json.dumps(entry.inputs['scene']['config'],indent=2)}

Observations
{entry.inputs['observations']}

Cycle time by deposited part (one block is approximately 0.1 s)
{cycle_lines or 'No deposited parts.'}

Events and faults
{event_lines or 'No events recorded.'}

Conclusion
{entry.results['correct']} correct placements of {entry.results['goal']} scheduled items. Automated score {entry.score}/100.
{entry.inputs['reflection']}

Limitations
Planar kinematics, idealized lift and digital signals. No electrical or structural dynamics.
"""
    response = HttpResponse(content, content_type="text/plain; charset=utf-8")
    response["Content-Disposition"] = 'attachment; filename="sorting-cell-report.txt"'
    return response


@extend_schema(responses={200: dict})
@api_view(["GET"])
def personal_data(request):
    from django.http import JsonResponse
    from .authentication import identity

    user = identity(request.user)
    result = {"account": user}
    if user["role"] == "student":
        member = membership(request, "student")
        owned = ChapterProgress.objects.filter(enrollment__student=member).order_by(
            "chapter__number"
        )
        result.update(
            {
                "progress": list(
                    owned.values(
                        "chapter__number",
                        "chapter__version__number",
                        "notes",
                        "read",
                        "bookmark",
                        "resume",
                    )[:100]
                ),
                "attempts": [
                    serialize_attempt(entry, True)
                    for entry in attempts(member).order_by("-created")[:100]
                ],
                "attempts_included": "Most recent 100. Earlier experiments remain in paginated attempt history.",
            }
        )
    response = JsonResponse(result, json_dumps_params={"indent": 2})
    response["Content-Disposition"] = (
        'attachment; filename="practicx-personal-data.json"'
    )
    return response
