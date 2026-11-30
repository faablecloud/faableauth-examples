# Faable Auth + FastAPI example

A FastAPI resource server that verifies Faable Auth access tokens (RS256 JWTs) against your tenant's JWKS and enforces scopes per route.
FastAPI 0.165 · PyJWT 2.15 (`PyJWKClient`) · pydantic-settings 2 · Python 3.11+

## What it shows

- Validating a bearer access token with PyJWT: signature against `<issuer>/.well-known/jwks.json` (resolved by `kid` and cached), algorithm pinned to `RS256`, `iss`, `aud` and `exp`.
- A `require_scope("read:orders")` dependency that accepts the scope from `scope` or `permissions` and answers `403 insufficient_scope` otherwise.
- `401`/`403` responses with the standard `WWW-Authenticate: Bearer` header.
- The **Authorize** button in Swagger UI (`/docs`) signing you in with Authorization Code + PKCE.
- CORS open to any origin, so any frontend example in this repo can call it.

| Route             | Access                                                           |
| ----------------- | ---------------------------------------------------------------- |
| `GET /api/public` | No token                                                         |
| `GET /api/private` | Any valid access token for your API; returns its `sub` and scopes |
| `GET /api/orders` | A token granting `read:orders` (in `scope` or `permissions`)     |
| `GET /docs`       | Interactive API docs, with an **Authorize** button               |

## Requirements

- Python 3.11 or later (FastAPI 0.165 dropped 3.10).
- A Faable Auth tenant ([get started](https://faable.com/docs/auth/get-started)) with an
  [API](https://faable.com/docs/auth/apis) registered under **Auth → APIs** in the
  [dashboard](https://dashboard.faable.com). Its identifier (for example `https://api.example.com`)
  is the audience this service accepts. Declare a `read:orders` permission on it to try `/api/orders`.
- Optional, for the `/docs` **Authorize** button: a public (SPA) client with
  - Allowed Callback URLs: `http://localhost:8000/docs/oauth2-redirect`
  - Allowed Web Origins: `http://localhost:8000`

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/fastapi

python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env   # then set FAABLE_AUTH_DOMAIN and FAABLE_AUTH_AUDIENCE
fastapi dev            # or: python main.py (honours PORT)
```

The API listens on <http://localhost:8000>.

## Configuration

Set these in `.env` or in the environment:

| Variable                | Required | Description                                                                                         |
| ----------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`    | Yes      | Your tenant's domain, with or without the protocol: `acme.auth.faable.link` or `https://acme.auth.faable.link` |
| `FAABLE_AUTH_AUDIENCE`  | Yes      | Your API's identifier. Tokens issued for any other audience are refused                             |
| `FAABLE_AUTH_CLIENT_ID` | No       | A public SPA client id, prefilled in the `/docs` **Authorize** dialog                               |
| `PORT`                  | No       | Port for `python main.py`. Default `8000`                                                           |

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
(cd fastapi && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com fastapi dev) &
node scripts/check-api.mjs http://127.0.0.1:8000   # all 16 checks passed
```

## How it works

- [`auth.py`](auth.py): `verify_token` (the `PyJWKClient` + `jwt.decode` checks, `401`) and `require_scope` (`403`).
- [`main.py`](main.py): the three routes, CORS and the Swagger UI OAuth settings.
- [`settings.py`](settings.py): reads `.env` and turns `FAABLE_AUTH_DOMAIN` into the issuer URL (no trailing slash).

`verify_token` is a plain `def`, not `async def`: `PyJWKClient` fetches the JWKS with a blocking
call, so FastAPI runs it in a threadpool and the event loop keeps serving other requests.

## Learn more

- [FastAPI quickstart](https://faable.com/docs/auth/quickstart/fastapi)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [APIs and permissions](https://faable.com/docs/auth/apis)
- [Client Credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials)
