import hashlib
import secrets
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import authenticate, login, logout, password_validation
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import transaction
from django.middleware.csrf import get_token
from django.utils import timezone
from django_otp import devices_for_user, login as otp_login, match_token
from django_otp.plugins.otp_totp.models import TOTPDevice
from drf_spectacular.utils import extend_schema
from rest_framework import serializers
from rest_framework.authentication import SessionAuthentication
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.exceptions import (
    AuthenticationFailed,
    PermissionDenied,
    ValidationError,
)
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from .schema import SessionResponse
from .throttling import WriteRateThrottle
from .models import AuditEvent, Institution, Invitation, Membership, User


def audit(request, action, target=None, institution=None):
    actor = request.user if request.user.is_authenticated else None
    AuditEvent.objects.create(
        actor=actor, action=action, target=target, institution=institution
    )


def identity(user):
    member = getattr(user, "membership", None)
    return {
        "id": user.pk,
        "name": user.first_name,
        "role": "founder" if user.platform_admin else member.role if member else None,
        "institution": member.institution.name if member else None,
        "slug": member.institution.slug if member else "",
        "preferences": user.preferences,
        "mfa": not settings.MFA_DISABLED and bool(list(devices_for_user(user))),
    }


def issue_code(member, recovery=False):
    Invitation.objects.filter(membership=member, used=None, revoked=None).update(
        revoked=timezone.now()
    )
    code = secrets.token_urlsafe(24)
    Invitation.objects.create(
        membership=member,
        digest=hashlib.sha256(code.encode()).hexdigest(),
        expires=timezone.now() + timedelta(days=2),
        recovery=recovery,
    )
    return code


def provision(institution, name, handle, role, cohort=None):
    if Membership.objects.filter(institution=institution, handle=handle).exists():
        raise ValidationError("That username already exists at this institution.")
    user = User.objects.create_user(
        username=f"{institution.slug}:{handle}", first_name=name
    )
    member = Membership.objects.create(
        institution=institution, user=user, handle=handle, role=role, cohort=cohort
    )
    return member, issue_code(member)


def privileged(user):
    return user.platform_admin or getattr(
        getattr(user, "membership", None), "role", None
    ) in {"teacher", "dean"}


class AuthInput(serializers.Serializer):
    name = serializers.SlugField(max_length=60, required=False)
    slug = serializers.SlugField(max_length=50, allow_blank=True, required=False)
    password = serializers.CharField(
        max_length=128, trim_whitespace=False, required=False
    )
    code = serializers.CharField(max_length=64, required=False)
    otp = serializers.RegexField(r"^\d{6}$", required=False)
    token = serializers.RegexField(r"^\d{6}$", required=False)


@extend_schema(request=AuthInput, responses=SessionResponse)
@api_view(["GET", "POST"])
@permission_classes([AllowAny])
@throttle_classes([WriteRateThrottle])
def session(request):
    if request.method == "GET":
        return Response(
            {
                "csrf": get_token(request),
                "mfa_available": not settings.MFA_DISABLED,
                "user": (
                    identity(request.user) if request.user.is_authenticated else None
                ),
            }
        )
    SessionAuthentication().enforce_csrf(request)
    data = AuthInput(data=request.data)
    data.is_valid(raise_exception=True)
    value = data.validated_data
    slug, handle = value.get("slug", "").lower(), value.get("name", "").lower()
    user = authenticate(
        request,
        username=f"{slug}:{handle}" if slug else handle,
        password=value.get("password"),
    )
    if user is None:
        raise AuthenticationFailed("Sign-in details could not be verified.")
    if not slug and not user.platform_admin:
        raise AuthenticationFailed("Sign-in details could not be verified.")
    device = None
    if not settings.MFA_DISABLED and privileged(user) and list(devices_for_user(user)):
        device = match_token(user, value.get("otp", ""))
        if device is None:
            raise ValidationError(
                {"detail": "Enter a valid authenticator code.", "mfa": True}
            )
    login(request, user)
    if device:
        otp_login(request, device)
    return Response(
        {
            "csrf": get_token(request),
            "mfa_available": not settings.MFA_DISABLED,
            "user": identity(user),
        }
    )


session.cls.throttle_scope = "auth"


@extend_schema(request=AuthInput, responses=dict)
@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([ScopedRateThrottle])
@transaction.atomic
def activate(request):
    SessionAuthentication().enforce_csrf(request)
    data = AuthInput(data=request.data)
    data.is_valid(raise_exception=True)
    code = data.validated_data.get("code", "")
    digest = hashlib.sha256(code.encode()).hexdigest()
    invitation = (
        Invitation.objects.select_for_update()
        .filter(digest=digest, used=None, revoked=None, expires__gt=timezone.now())
        .first()
    )
    if invitation is None or not invitation.membership.user.is_active:
        raise ValidationError("This access code is invalid or expired.")
    user = invitation.membership.user
    password = data.validated_data.get("password", "")
    try:
        password_validation.validate_password(password, user)
    except DjangoValidationError as exc:
        raise ValidationError(exc.messages) from exc
    user.set_password(password)
    user.save(update_fields=["password"])
    invitation.used = timezone.now()
    invitation.save(update_fields=["used"])
    audit(
        request,
        "account.recovered" if invitation.recovery else "account.activated",
        invitation.membership_id,
        invitation.membership.institution,
    )
    return Response({"activated": True})


activate.cls.throttle_scope = "auth"


@extend_schema(request=None, responses=dict)
@api_view(["POST"])
def signout(request):
    logout(request)
    return Response({"csrf": get_token(request)})


@extend_schema(request=AuthInput, responses=dict)
@api_view(["GET", "POST"])
@throttle_classes([WriteRateThrottle])
def mfa(request):
    if not privileged(request.user):
        raise PermissionDenied()
    if request.method == "GET":
        return Response(
            {
                "required": not settings.MFA_DISABLED and settings.LOGIN_MFA_REQUIRED,
                "enabled": not settings.MFA_DISABLED
                and bool(list(devices_for_user(request.user))),
                "verified": not settings.MFA_DISABLED and request.user.is_verified(),
            }
        )
    if settings.MFA_DISABLED:
        raise PermissionDenied("Authenticator setup is disabled for this deployment.")
    if list(devices_for_user(request.user)):
        raise ValidationError("MFA is already enabled.")
    data = AuthInput(data=request.data)
    data.is_valid(raise_exception=True)
    value = data.validated_data
    if not request.user.check_password(value.get("password", "")):
        raise PermissionDenied("Password confirmation failed.")
    with transaction.atomic():
        User.objects.select_for_update().get(pk=request.user.pk)
        if TOTPDevice.objects.filter(user=request.user, confirmed=True).exists():
            raise ValidationError("MFA is already enabled.")
        pending = TOTPDevice.objects.filter(user=request.user, confirmed=False)
        if not value.get("token"):
            pending.delete()
            device = TOTPDevice.objects.create(
                user=request.user, name="PracticX", confirmed=False
            )
            return Response({"uri": device.config_url})
        device = pending.filter(name="PracticX").first()
        if device is None:
            raise ValidationError("Generate a setup URI before verifying.")
        if not device.verify_token(value["token"]):
            raise ValidationError("The code could not be verified.")
        device.confirmed = True
        device.save(update_fields=["confirmed"])
        otp_login(request, device)
        return Response({"enabled": True})


mfa.cls.throttle_scope = "auth"


class VerifiedStaffMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        from django.http import JsonResponse

        if (
            not settings.MFA_DISABLED
            and settings.LOGIN_MFA_REQUIRED
            and request.path.startswith("/api/v1/")
            and request.path
            not in {"/api/v1/session/", "/api/v1/logout/", "/api/v1/mfa/"}
            and request.user.is_authenticated
            and privileged(request.user)
            and not request.user.is_verified()
        ):
            return JsonResponse(
                {"detail": "Set up and verify MFA to continue."}, status=403
            )
        response = self.get_response(request)
        if request.path.startswith("/api/v1/"):
            response["Cache-Control"] = "private, no-store"
        return response


class ProfileInput(serializers.Serializer):
    name = serializers.CharField(max_length=100)
    notifications = serializers.BooleanField()
    reduced_effects = serializers.BooleanField()


@extend_schema(request=ProfileInput, responses=dict)
@api_view(["PATCH"])
def profile(request):
    data = ProfileInput(data=request.data)
    data.is_valid(raise_exception=True)
    value = data.validated_data
    request.user.first_name = value["name"]
    request.user.preferences = {
        key: value[key] for key in ["notifications", "reduced_effects"]
    }
    request.user.save(update_fields=["first_name", "preferences"])
    return Response({"user": identity(request.user)})


class CurrentPassword(serializers.Serializer):
    current = serializers.CharField(max_length=128, trim_whitespace=False)


class PasswordInput(CurrentPassword):
    password = serializers.CharField(max_length=128, trim_whitespace=False)


@extend_schema(request=PasswordInput, responses=dict)
@api_view(["POST"])
@throttle_classes([ScopedRateThrottle])
def change_password(request):
    from django.contrib.auth import update_session_auth_hash

    data = PasswordInput(data=request.data)
    data.is_valid(raise_exception=True)
    value = data.validated_data
    if not request.user.check_password(value["current"]):
        raise PermissionDenied("Current password is incorrect.")
    try:
        password_validation.validate_password(value["password"], request.user)
    except DjangoValidationError as exc:
        raise ValidationError(exc.messages) from exc
    request.user.set_password(value["password"])
    request.user.save(update_fields=["password"])
    update_session_auth_hash(request, request.user)
    return Response({"changed": True})


change_password.cls.throttle_scope = "auth"


@extend_schema(request=CurrentPassword, responses=dict)
@api_view(["POST"])
@throttle_classes([ScopedRateThrottle])
def rotate_sessions(request):
    from django.contrib.auth import update_session_auth_hash

    data = CurrentPassword(data=request.data)
    data.is_valid(raise_exception=True)
    password = data.validated_data["current"]
    if not request.user.check_password(password):
        raise PermissionDenied("Current password is incorrect.")
    # Rehash with a fresh salt. Previous session hashes immediately stop matching.
    request.user.set_password(password)
    request.user.save(update_fields=["password"])
    update_session_auth_hash(request, request.user)
    return Response({"revoked": True})


rotate_sessions.cls.throttle_scope = "auth"
