from rest_framework import serializers


class Identity(serializers.Serializer):
    id = serializers.UUIDField()
    name = serializers.CharField()
    role = serializers.ChoiceField(
        choices=["founder", "dean", "teacher", "student"], allow_null=True
    )
    institution = serializers.CharField(allow_null=True)
    slug = serializers.CharField(allow_blank=True)
    preferences = serializers.DictField(child=serializers.BooleanField())
    mfa = serializers.BooleanField()


class SessionResponse(serializers.Serializer):
    csrf = serializers.CharField()
    mfa_available = serializers.BooleanField()
    user = Identity(allow_null=True)


class ChapterPreview(serializers.Serializer):
    number = serializers.IntegerField()
    title = serializers.CharField()
    description = serializers.CharField()
    status = serializers.ChoiceField(choices=["active", "planned"])
    minutes = serializers.CharField(required=False)
    prerequisites = serializers.CharField(required=False)
    objectives = serializers.ListField(child=serializers.CharField())
    components = serializers.ListField(child=serializers.CharField())
    workshop = serializers.CharField()
    acceptance = serializers.CharField()
    references = serializers.ListField(child=serializers.CharField(), required=False)


class ChapterProgressSummary(ChapterPreview):
    read = serializers.BooleanField()
    bookmark = serializers.BooleanField()
    complete = serializers.BooleanField()


class CourseResponse(serializers.Serializer):
    title = serializers.CharField()
    version = serializers.IntegerField()
    chapters = ChapterProgressSummary(many=True)


class CatalogResponse(serializers.Serializer):
    chapters = ChapterPreview(many=True)


class AttemptResults(serializers.Serializer):
    correct = serializers.IntegerField()
    goal = serializers.IntegerField()
    phase = serializers.CharField()
    fault = serializers.CharField()


class AttemptRow(serializers.Serializer):
    id = serializers.UUIDField()
    created = serializers.DateTimeField()
    student = serializers.CharField()
    engine = serializers.CharField()
    rubric = serializers.IntegerField()
    score = serializers.IntegerField()
    reviewed_score = serializers.IntegerField(allow_null=True)
    feedback = serializers.CharField(allow_null=True)
    results = AttemptResults()


class AttemptsPage(serializers.Serializer):
    results = AttemptRow(many=True)
    next = serializers.IntegerField(allow_null=True)


class FullAttempt(AttemptRow):
    results = serializers.DictField()
    inputs = serializers.DictField()


class DraftResponse(serializers.Serializer):
    scene = serializers.DictField(allow_null=True)
    revision = serializers.IntegerField()


class DraftWriteResponse(serializers.Serializer):
    revision = serializers.IntegerField()


class QuizResultDetail(serializers.Serializer):
    correct = serializers.BooleanField()
    explanation = serializers.CharField()


class QuizResult(serializers.Serializer):
    correct = serializers.IntegerField()
    total = serializers.IntegerField()
    result = QuizResultDetail(many=True)
