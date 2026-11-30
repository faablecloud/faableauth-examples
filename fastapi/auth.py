from typing import Annotated

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2AuthorizationCodeBearer

from settings import settings

ISSUER = settings.issuer
AUDIENCE = settings.faable_auth_audience

# Built once: it caches the JWKS and re-fetches only when a token shows an unknown `kid`.
jwks_client = jwt.PyJWKClient(f"{ISSUER}/.well-known/jwks.json")

# Reads `Authorization: Bearer <token>` and wires the Authorize button in /docs to the
# tenant's login. auto_error=False so a missing token gets our own 401 below.
oauth2 = OAuth2AuthorizationCodeBearer(
    authorizationUrl=f"{ISSUER}/authorize",
    tokenUrl=f"{ISSUER}/oauth/token",
    scopes={"read:orders": "Read orders"},
    auto_error=False,
)


def verify_token(token: Annotated[str | None, Depends(oauth2)]) -> dict:
    # A plain `def`: PyJWKClient fetches the JWKS with a blocking call, so FastAPI runs this
    # in a threadpool instead of stalling the event loop.
    if not token:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail="missing_token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        signing_key = jwks_client.get_signing_key_from_jwt(token)
        return jwt.decode(
            token,
            signing_key.key,
            algorithms=["RS256"],  # fixed here: the token's header is controlled by its sender
            audience=AUDIENCE,
            issuer=ISSUER,
            options={"require": ["exp", "iss", "aud", "sub"]},
        )
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status.HTTP_401_UNAUTHORIZED,
            detail="invalid_token",
            headers={"WWW-Authenticate": 'Bearer error="invalid_token"'},
        ) from exc


Claims = Annotated[dict, Depends(verify_token)]


def granted(claims: dict) -> set[str]:
    """`scope` and `permissions` are space-separated strings: split them, never substring-match."""
    return set(f"{claims.get('scope') or ''} {claims.get('permissions') or ''}".split())


def require_scope(required: str):
    def guard(claims: Claims) -> dict:
        if required not in granted(claims):
            raise HTTPException(
                status.HTTP_403_FORBIDDEN,
                detail="insufficient_scope",
                headers={
                    "WWW-Authenticate": f'Bearer error="insufficient_scope", scope="{required}"'
                },
            )
        return claims

    return guard
