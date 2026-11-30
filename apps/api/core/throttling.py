from rest_framework.permissions import SAFE_METHODS
from rest_framework.throttling import ScopedRateThrottle


class WriteRateThrottle(ScopedRateThrottle):
    """Keep anti-brute-force budgets for credential or state changes."""

    def allow_request(self, request, view):
        return request.method in SAFE_METHODS or super().allow_request(request, view)
