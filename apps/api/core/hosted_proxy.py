from ipaddress import ip_address
from secrets import compare_digest

from django.conf import settings
from django.http import JsonResponse


class HostedProxyMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if settings.HOSTED and request.path.startswith("/api/v1/"):
            provided = request.headers.get("X-Practicx-Proxy-Secret", "")
            if not compare_digest(
                provided.encode(), settings.HOSTED_PROXY_SECRET.encode()
            ):
                response = JsonResponse(
                    {"detail": "Use the PracticX web app."}, status=403
                )
                response["Cache-Control"] = "private, no-store"
                return response

            # Only a proxy that passed the shared-secret guard can set the rate-limit identity.
            request.META.pop("HTTP_X_FORWARDED_FOR", None)
            try:
                client = str(
                    ip_address(request.headers.get("X-Practicx-Client-IP", ""))
                )
            except ValueError:
                client = request.META.get("REMOTE_ADDR", "unknown")
            request.META["REMOTE_ADDR"] = client
            request.META["HTTP_X_FORWARDED_FOR"] = client
        return self.get_response(request)
