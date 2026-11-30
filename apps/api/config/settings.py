import os
from pathlib import Path
from urllib.parse import unquote, urlsplit

BASE_DIR = Path(__file__).resolve().parents[1]
ROOT = BASE_DIR.parents[1]
PRODUCTION = os.environ.get("PRACTICX_ENV") == "production"
HOSTED = os.environ.get("PRACTICX_HOSTED") == "1"
HOSTED_PROXY_SECRET = os.environ.get("PRACTICX_PROXY_SECRET", "")
if HOSTED and (not PRODUCTION or len(HOSTED_PROXY_SECRET) < 32):
    raise RuntimeError(
        "Hosted mode requires production settings and a strong private proxy secret."
    )
DEBUG = not PRODUCTION and os.environ.get("DJANGO_DEBUG") == "1"
SECRET_KEY = (
    os.environ["DJANGO_SECRET_KEY"]
    if PRODUCTION
    else os.environ.get(
        "DJANGO_SECRET_KEY", "local-development-only-practicx-django-secret-key"
    )
)
if PRODUCTION and (
    len(SECRET_KEY) < 50 or SECRET_KEY.startswith(("local-", "replace-"))
):
    raise RuntimeError("Configure a strong DJANGO_SECRET_KEY in production mode.")
ALLOWED_HOSTS = os.environ.get(
    "DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,api,testserver"
).split(",")
if HOSTED and os.environ.get("RENDER_EXTERNAL_HOSTNAME"):
    ALLOWED_HOSTS.append(os.environ["RENDER_EXTERNAL_HOSTNAME"])
CSRF_TRUSTED_ORIGINS = [
    value
    for value in os.environ.get("DJANGO_CSRF_TRUSTED_ORIGINS", "").split(",")
    if value
]
INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "rest_framework",
    "drf_spectacular",
    "django_otp",
    "django_otp.plugins.otp_totp",
    "core",
]
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "core.hosted_proxy.HostedProxyMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django_otp.middleware.OTPMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]
ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
DATABASES = {
    "default": {
        "ENGINE": "django.db.backends.sqlite3",
        "NAME": os.environ.get("PRACTICX_SQLITE_PATH", BASE_DIR / "local.sqlite3"),
    }
}
if os.environ.get("POSTGRES_HOST"):
    DATABASES["default"] = {
        "ENGINE": "django.db.backends.postgresql",
        "HOST": os.environ["POSTGRES_HOST"],
        "NAME": os.environ["POSTGRES_DB"],
        "USER": os.environ["POSTGRES_USER"],
        "PASSWORD": os.environ["POSTGRES_PASSWORD"],
        "CONN_MAX_AGE": 30,
        "CONN_HEALTH_CHECKS": True,
    }
if HOSTED:
    database_url = urlsplit(os.environ.get("DATABASE_URL", ""))
    if database_url.scheme not in {"postgres", "postgresql"} or not all(
        (
            database_url.hostname,
            database_url.username,
            database_url.password,
            database_url.path.strip("/"),
        )
    ):
        raise RuntimeError("Configure the Render internal PostgreSQL connection URL.")
    DATABASES["default"] = {
        "ENGINE": "django.db.backends.postgresql",
        "HOST": database_url.hostname,
        "PORT": database_url.port or 5432,
        "NAME": unquote(database_url.path.lstrip("/")),
        "USER": unquote(database_url.username),
        "PASSWORD": unquote(database_url.password),
        "CONN_MAX_AGE": 30,
        "CONN_HEALTH_CHECKS": True,
    }
if PRODUCTION and DATABASES["default"]["ENGINE"] != "django.db.backends.postgresql":
    raise RuntimeError("PostgreSQL is required in production mode.")
AUTH_USER_MODEL = "core.User"
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": f"django.contrib.auth.password_validation.{name}"}
    for name in [
        "UserAttributeSimilarityValidator",
        "MinimumLengthValidator",
        "CommonPasswordValidator",
        "NumericPasswordValidator",
    ]
]
USE_TZ = True
SESSION_COOKIE_AGE = 12 * 60 * 60
SESSION_EXPIRE_AT_BROWSER_CLOSE = True
DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
DATA_UPLOAD_MAX_MEMORY_SIZE = 512 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 256 * 1024
SESSION_COOKIE_SECURE = CSRF_COOKIE_SECURE = PRODUCTION
SESSION_COOKIE_HTTPONLY = CSRF_COOKIE_HTTPONLY = True
SESSION_COOKIE_SAMESITE = CSRF_COOKIE_SAMESITE = "Lax"
SECURE_SSL_REDIRECT = PRODUCTION
SECURE_REDIRECT_EXEMPT = [r"^(health|ready)/$"] if HOSTED else []
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_HSTS_SECONDS = 31536000 if PRODUCTION else 0
SECURE_REFERRER_POLICY = "same-origin"
X_FRAME_OPTIONS = "DENY"
MFA_DISABLED = os.environ.get("PRACTICX_MFA_DISABLED") == "1"
LOGIN_MFA_REQUIRED = not MFA_DISABLED and (
    PRODUCTION or os.environ.get("PRACTICX_REQUIRE_MFA") == "1"
)
REST_FRAMEWORK = {
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_AUTHENTICATION_CLASSES": [
        "rest_framework.authentication.SessionAuthentication"
    ],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_THROTTLE_RATES": {
        "auth": "15/min",
        "replay": "12/min",
        "import": "20/min",
    },
    "NUM_PROXIES": int(os.environ.get("PRACTICX_PROXIES", "1")),
}
SPECTACULAR_SETTINGS = {
    "TITLE": "PracticX API",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "COMPONENT_SPLIT_REQUEST": True,
}
MIDDLEWARE.append("core.authentication.VerifiedStaffMiddleware")
