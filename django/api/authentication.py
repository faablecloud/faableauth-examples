from dataclasses import dataclass

import jwt
from django.conf import settings
from rest_framework import authentication, exceptions

# Built once: it caches the JWKS and re-fetches only when a token shows an unknown `kid`.
jwks_client = jwt.PyJWKClient(f"{settings.FAABLE_AUTH_ISSUER}/.well-known/jwks.json")


@dataclass
class TokenUser:
    """The caller, as described by a verified access token. Not a Django model."""

    claims: dict

    @property
    def sub(self) -> str:
        # `user_...` for a person, the client id for a machine-to-machine token.
        return self.claims["sub"]

    @property
    def is_authenticated(self) -> bool:
        return True


class FaableAuthentication(authentication.BaseAuthentication):
    """Verifies `Authorization: Bearer <access token>` issued by your Faable Auth tenant."""

    def authenticate(self, request):
        header = authentication.get_authorization_header(request).split()
        if not header or header[0].lower() != b"bearer":
            return None  # no token: IsAuthenticated answers 401
        if len(header) != 2:
            raise exceptions.AuthenticationFailed("invalid_token")

        token = header[1].decode("latin-1")
        try:
            signing_key = jwks_client.get_signing_key_from_jwt(token)
            claims = jwt.decode(
                token,
                signing_key.key,
                algorithms=["RS256"],  # fixed here: the token's header is controlled by its sender
                audience=settings.FAABLE_AUTH_AUDIENCE,
                issuer=settings.FAABLE_AUTH_ISSUER,
                options={"require": ["exp", "iss", "aud", "sub"]},
            )
        except jwt.PyJWTError as exc:
            raise exceptions.AuthenticationFailed("invalid_token") from exc

        # request.user is the token's subject, request.auth the full set of claims.
        return TokenUser(claims), claims

    def authenticate_header(self, request):
        # Sent with every 401. `error="invalid_token"` only when a bearer token was presented.
        header = authentication.get_authorization_header(request).split()
        if header and header[0].lower() == b"bearer":
            return 'Bearer error="invalid_token"'
        return "Bearer"
