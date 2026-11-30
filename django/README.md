# Faable Auth + Django REST Framework example

A Django REST Framework API that verifies Faable Auth access tokens (RS256 JWTs) against your tenant's JWKS, with a DRF authentication class and a scope permission class.
Django 6.1 · Django REST Framework 3.18 · PyJWT 2.15 (`PyJWKClient`) · django-cors-headers 4 · Python 3.12+

## What it shows

- `FaableAuthentication`, a DRF authentication class that validates the bearer token with PyJWT: signature against `<issuer>/.well-known/jwks.json` (resolved by `kid` and cached), algorithm pinned to `RS256`, `iss`, `aud` and `exp`.
- `HasScope`, a DRF permission class: set `required_scope = "read:orders"` on a view and it accepts the scope from `scope` or `permissions`, or answers `403 insufficient_scope`.
- `401`/`403` responses with the standard `WWW-Authenticate: Bearer` header.
- A stateless API: no database, no sessions, no Django user model. `request.user.sub` and `request.auth` (the claims) come from the token.
- CORS open to any origin with `django-cors-headers`, so any frontend example in this repo can call it.

| Route              | Access                                                            |
| ------------------ | ----------------------------------------------------------------- |
| `GET /api/public`  | No token                                                          |
| `GET /api/private` | Any valid access token for your API; returns its `sub` and scopes |
| `GET /api/orders`  | A token granting `read:orders` (in `scope` or `permissions`)      |

## Requirements

- Python 3.12 or later (required by Django 6).
- A Faable Auth tenant ([get started](https://faable.com/docs/auth/get-started)) with an
  [API](https://faable.com/docs/auth/apis) registered under **Auth → APIs** in the
  [dashboard](https://dashboard.faable.com). Its identifier (for example `https://api.example.com`)
  is the audience this service accepts. Declare a `read:orders` permission on it to try `/api/orders`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/django

python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env   # then set FAABLE_AUTH_DOMAIN and FAABLE_AUTH_AUDIENCE
python manage.py runserver ${PORT:-8000}
```

The API listens on <http://localhost:8000>. There are no migrations to run.

## Configuration

Set these in `.env` or in the environment:

| Variable               | Required | Description                                                                                         |
| ---------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`   | Yes      | Your tenant's domain, with or without the protocol: `acme.auth.faable.link` or `https://acme.auth.faable.link` |
| `FAABLE_AUTH_AUDIENCE` | Yes      | Your API's identifier. Tokens issued for any other audience are refused                             |
| `DJANGO_SECRET_KEY`    | In production | Django's secret key. A development placeholder is used when unset                              |
| `DJANGO_DEBUG`         | No       | `true` (default) or `false`                                                                         |
| `DJANGO_ALLOWED_HOSTS` | No       | Comma-separated host names. Default `localhost,127.0.0.1`                                           |
| `PORT`                 | No       | Passed to `runserver` in the command above. Default `8000`                                          |

## Try it

```bash
curl -i http://localhost:8000/api/public                                         # 200
curl -i http://localhost:8000/api/private                                        # 401, WWW-Authenticate: Bearer
curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:8000/api/private # 200 { "sub": ..., "scope": ... }
curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:8000/api/orders  # 200, or 403 insufficient_scope
```

Get `$ACCESS_TOKEN` from a frontend that signs in with your API's identifier as `audience`, or
from a machine client with the
[Client Credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials). A token
requested without an audience (`aud` = `<issuer>/userinfo`) is refused.

To check it without a tenant, run the repo's mock issuer and test suite from the repo root:

```bash
node scripts/mock-issuer.mjs &   # a fake tenant on http://127.0.0.1:4010
(cd django && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com python manage.py runserver 8000) &
node scripts/check-api.mjs http://127.0.0.1:8000   # all 16 checks passed
```

## How it works

- [`api/authentication.py`](api/authentication.py): `FaableAuthentication`, the `PyJWKClient` + `jwt.decode` checks; a bad token raises `401 invalid_token`.
- [`api/permissions.py`](api/permissions.py): `HasScope`, which splits `scope` and `permissions` on whitespace and raises `403 insufficient_scope`.
- [`api/views.py`](api/views.py): the three views, each declaring its authentication and permission classes.
- [`config/settings.py`](config/settings.py): DRF defaults (`FaableAuthentication` + `IsAuthenticated`), CORS, and `FAABLE_AUTH_DOMAIN` turned into the issuer URL (no trailing slash).

## Learn more

- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens): the checks every API must make
- [FastAPI quickstart](https://faable.com/docs/auth/quickstart/fastapi): the same PyJWT verifier, step by step
- [APIs and permissions](https://faable.com/docs/auth/apis)
- [Client Credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials)
- [Django REST Framework: authentication](https://www.django-rest-framework.org/api-guide/authentication/)
