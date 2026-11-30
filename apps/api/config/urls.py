from django.db import connection
from django.http import JsonResponse
from django.urls import path
from drf_spectacular.views import SpectacularAPIView
from core import administration as admin, authentication as auth, learning


def health(request):
    return JsonResponse({"status": "ok"})


def ready(request):
    from django.db import DatabaseError

    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except DatabaseError:
        return JsonResponse({"status": "unavailable"}, status=503)
    return JsonResponse({"status": "ready"})


urlpatterns = [
    path("health/", health),
    path("ready/", ready),
    path("api/v1/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/session/", auth.session),
    path("api/v1/activate/", auth.activate),
    path("api/v1/logout/", auth.signout),
    path("api/v1/mfa/", auth.mfa),
    path("api/v1/profile/", auth.profile),
    path("api/v1/profile/password/", auth.change_password),
    path("api/v1/profile/sessions/", auth.rotate_sessions),
    path("api/v1/profile/export/", learning.personal_data),
    path("api/v1/catalog/", admin.public_catalog),
    path("api/v1/platform/overview/", admin.platform_overview),
    path("api/v1/institutions/", admin.institutions),
    path("api/v1/institutions/<uuid:pk>/", admin.license_record),
    path("api/v1/organization/", admin.organization),
    path("api/v1/imports/preview/", admin.import_preview),
    path("api/v1/organization/roster-export/", admin.roster_export),
    path("api/v1/imports/<uuid:pk>/commit/", admin.import_commit),
    path("api/v1/imports/template/", admin.template),
    path("api/v1/analytics/", admin.analytics),
    path("api/v1/analytics/export/", admin.analytics_export),
    path("api/v1/audit/", admin.audit_log),
    path("api/v1/author/", admin.author),
    path("api/v1/course/", learning.course),
    path("api/v1/chapters/<int:number>/", learning.chapter),
    path("api/v1/chapters/<int:number>/quiz/", learning.quiz),
    path("api/v1/workshop/draft/", learning.draft),
    path("api/v1/experiments/", learning.experiments),
    path("api/v1/experiments/<uuid:pk>/", learning.experiment),
    path("api/v1/experiments/<uuid:pk>/report/", learning.report),
]
