"""Faable Auth access-token validation for Flask: `@require_auth` and `@require_scope`."""

import os
from functools import wraps

import jwt
from flask import g, jsonify, request


def normalize_issuer(domain: str) -> str:
    """`acme.auth.faable.link` -> `https://acme.auth.faable.link`; a URL with a protocol is kept.

    The issuer never has a trailing slash: it must equal the token's `iss` claim exactly.
    """
    domain = domain.strip().rstrip("/")
    if not domain.startswith(("https://", "http://")):
        domain = f"https://{domain}"
    return domain


def _required_env(name: str) -> str:
    value = os.environ.get(name, "").strip()
    if not value:
        raise RuntimeError(f"{name} is not set (see .env.example)")
    return value


ISSUER = normalize_issuer(_required_env("FAABLE_AUTH_DOMAIN"))
AUDIENCE = _required_env("FAABLE_AUTH_AUDIENCE")

# Built once: it caches the JWKS and re-fetches only when a token shows an unknown `kid`.
jwks_client = jwt.PyJWKClient(f"{ISSUER}/.well-known/jwks.json")


def _error(status: int, error: str, description: str, www_authenticate: str):
    response = jsonify(error=error, error_description=description)
    response.status_code = status
    response.headers["WWW-Authenticate"] = www_authenticate
    return response


def _bearer_token() -> str | None:
    scheme, _, token = request.headers.get("Authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not token.strip():
        return None
    return token.strip()


def verify_token(token: str) -> dict:
    """Checks signature (RS256, key by `kid`), issuer, audience and expiry. Raises jwt.PyJWTError."""
    signing_key = jwks_client.get_signing_key_from_jwt(token)
    return jwt.decode(
        token,
        signing_key.key,
        algorithms=["RS256"],  # fixed here: the token's header is controlled by its sender
        audience=AUDIENCE,
        issuer=ISSUER,
        options={"require": ["exp", "iss", "aud", "sub"]},
    )


def require_auth(view):
    """401 unless the request carries a valid access token. The claims end up in `g.claims`."""

    @wraps(view)
    def wrapper(*args, **kwargs):
        token = _bearer_token()
        if token is None:
            return _error(401, "missing_token", "An access token is required", "Bearer")
        try:
            g.claims = verify_token(token)
        except jwt.PyJWTError:
            return _error(
                401,
                "invalid_token",
                "The access token is invalid or expired",
                'Bearer error="invalid_token"',
            )
        return view(*args, **kwargs)

    return wrapper


def granted(claims: dict) -> set[str]:
    """`scope` and `permissions` are space-separated strings: split them, never substring-match."""
    return set(f"{claims.get('scope') or ''} {claims.get('permissions') or ''}".split())


def require_scope(required: str):
    """403 unless the token grants `required` in `scope` or `permissions`. Implies `@require_auth`."""

    def decorator(view):
        @wraps(view)
        @require_auth
        def wrapper(*args, **kwargs):
            if required not in granted(g.claims):
                return _error(
                    403,
                    "insufficient_scope",
                    f"The access token does not grant {required}",
                    f'Bearer error="insufficient_scope", scope="{required}"',
                )
            return view(*args, **kwargs)

        return wrapper

    return decorator
