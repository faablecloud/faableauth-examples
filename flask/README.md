# Faable Auth + Flask example

A Flask API that validates Faable Auth JWT access tokens against your tenant's JWKS and enforces scopes with two decorators.
Flask 3.1 · PyJWT 2.15 (`PyJWKClient`) · flask-cors 6 · Python 3.10+

## What it shows

- `@require_auth`: reads `Authorization: Bearer <token>`, verifies the RS256 signature with the key
  matching the token's `kid` (fetched from `<issuer>/.well-known/jwks.json` and cached), and checks
  `iss`, `aud` and `exp`. Fails with `401`.
- `@require_scope("read:orders")`: accepts the scope in either `scope` or `permissions`
  (space-separated strings, split, never substring-matched). Fails with `403`.
- The verified claims are stored on `flask.g.claims` for the view to use.
- RFC 6750 `WWW-Authenticate` headers: `Bearer`, `Bearer error="invalid_token"`,
  `Bearer error="insufficient_scope", scope="read:orders"`.
- CORS open to any origin with `flask-cors`, so any frontend example in this repo can call it.

| Route              | Access                                                        |
| ------------------ | ------------------------------------------------------------- |
| `GET /api/public`  | Public                                                        |
| `GET /api/private` | Any valid access token for this API                           |
| `GET /api/orders`  | A token granting `read:orders` in `scope` or `permissions`    |

## Requirements

- Python 3.10 or later
- A [Faable Auth](https://faable.com/docs/auth/get-started) tenant with an
  [API](https://faable.com/docs/auth/apis) registered in it (dashboard: **Auth → APIs**). Its
  **identifier** (for example `https://api.example.com`) is `FAABLE_AUTH_AUDIENCE`. To try
  `/api/orders`, add a `read:orders` permission to that API and grant it to your user through a role.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/flask

python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt

cp .env.example .env   # then set your tenant's domain and API identifier
python app.py          # development server on http://127.0.0.1:8000
```

In production, run it with gunicorn (included in `requirements.txt`) instead of the development server:

```bash
gunicorn --bind 0.0.0.0:${PORT:-8000} --workers 2 app:app
```

## Configuration

Set these in `.env` or in the environment:

| Variable               | Required | Description                                                                                          |
| ---------------------- | -------- | ---------------------------------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`   | Yes      | Your tenant's domain, with or without the protocol: `acme.auth.faable.link` or `https://acme.auth.faable.link` |
| `FAABLE_AUTH_AUDIENCE` | Yes      | The identifier of your API. Tokens issued for any other audience are refused                         |
| `PORT`                 | No       | Port for `python app.py`. Defaults to `8000`                                                         |

## Try it

```bash
curl -i http://127.0.0.1:8000/api/public
# 200 {"message": "Public endpoint: no token needed."}

curl -i http://127.0.0.1:8000/api/private
# 401, WWW-Authenticate: Bearer

curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://127.0.0.1:8000/api/private
# 200 {"sub": "user_...", "scope": "...", "permissions": "...", ...}

curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://127.0.0.1:8000/api/orders
# 200 {"orders": [...], "sub": "..."} with read:orders, otherwise
# 403, WWW-Authenticate: Bearer error="insufficient_scope", scope="read:orders"
```

A frontend gets `$ACCESS_TOKEN` by passing your API identifier as `audience` when it signs the
user in (all the frontend examples in this repo do, through `FAABLE_AUTH_AUDIENCE`); a machine
client gets one with the [client credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials).
A token requested without an audience is meant for `/userinfo` only, and this API rejects it.

No tenant at hand? The repo ships a mock issuer and a test script that runs 16 checks (expired,
wrong key, unknown `kid`, `alg: none`, wrong issuer or audience, look-alike scopes, ...). From the
repo root:

```bash
node scripts/mock-issuer.mjs &
FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com python flask/app.py &
node scripts/check-api.mjs http://127.0.0.1:8000
```

## How it works

- [`auth.py`](auth.py): normalizes the issuer, builds the `PyJWKClient`, and defines
  `verify_token`, `@require_auth` and `@require_scope`. The algorithm is pinned to `RS256` in code,
  never read from the token.
- [`app.py`](app.py): the Flask app, CORS setup and the three routes.
- [`.env.example`](.env.example): the configuration to copy into `.env`.

## Learn more

- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [APIs: identifiers and permissions](https://faable.com/docs/auth/apis)
- [Roles and permissions](https://faable.com/docs/auth/roles-and-permissions)
- [FastAPI quickstart](https://faable.com/docs/auth/quickstart/fastapi) (the same PyJWT checks in FastAPI)
- [PyJWT: retrieving keys from a JWKS endpoint](https://pyjwt.readthedocs.io/en/stable/usage.html#retrieve-rsa-signing-keys-from-a-jwks-endpoint)
