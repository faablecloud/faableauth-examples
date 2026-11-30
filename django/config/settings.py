"""Settings for the Faable Auth + Django REST Framework example.

A stateless API: no database, no sessions, no Django users. Identity comes from the access token.
"""

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def normalize_issuer(domain: str) -> str:
    """`acme.auth.faable.link` -> `https://acme.auth.faable.link`; a URL with a protocol is kept.

    The issuer never has a trailing slash: it must equal the token's `iss` claim exactly.
    """
    domain = domain.strip().rstrip("/")
    if not domain.startswith(("https://", "http://")):
        domain = f"https://{domain}"
    return domain


FAABLE_AUTH_ISSUER = normalize_issuer(os.environ["FAABLE_AUTH_DOMAIN"])
FAABLE_AUTH_AUDIENCE = os.environ["FAABLE_AUTH_AUDIENCE"]

SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "insecure-dev-only-key")
DEBUG = os.environ.get("DJANGO_DEBUG", "true").lower() == "true"
ALLOWED_HOSTS = os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1").split(",")

INSTALLED_APPS = [
    "corsheaders",
    "rest_framework",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
DATABASES = {}
USE_TZ = True

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["api.authentication.FaableAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": ["rest_framework.permissions.IsAuthenticated"],
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    # No django.contrib.auth: anonymous requests get request.user = None.
    "UNAUTHENTICATED_USER": None,
}

# Bearer tokens, no cookies: any origin may call /api/* with an Authorization header.
CORS_ALLOW_ALL_ORIGINS = True
CORS_URLS_REGEX = r"^/api/.*$"
