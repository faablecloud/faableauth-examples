# Faable Auth + Laravel example

A Laravel API that validates Faable Auth JWT access tokens (RS256 signature against the tenant's JWKS, issuer, audience, expiry) in middleware and enforces scopes per route.
Laravel 13 · PHP 8.3+ · [`firebase/php-jwt`](https://github.com/firebase/php-jwt) 7

## What it shows

- A `faable.auth` middleware that verifies the `Authorization: Bearer` token locally with php-jwt's `CachedKeySet`: the JWKS lives in Laravel's cache and is refetched when a token arrives with an unknown `kid` (key rotation). No call to Faable per request.
- The algorithm pinned to `RS256`, and `iss` and `aud` checked by hand (php-jwt does not check them). Tokens requested without an audience (`aud` = `<issuer>/userinfo`) are rejected.
- A `faable.scope:read:orders` middleware that reads `scope` and `permissions` as space-separated strings, never as substrings.
- `401` with `WWW-Authenticate: Bearer error="invalid_token"` for a bad token, `403` with `error="insufficient_scope"` for a missing scope.
- CORS open to any origin on `api/*` with Laravel's built-in `config/cors.php`, so the frontend examples in this repo can call it. No database.

## Requirements

- PHP 8.3 or later and Composer 2 (or Docker, see below).
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), under **Auth → APIs**, create an API:
  - **Identifier**: `https://api.example.com` (any URL or URN; it becomes the token's `aud`). Use the same value as `FAABLE_AUTH_AUDIENCE`.
  - **Permissions**: add `read:orders`.
  - **Token dialect**: `access_token_authz` if you want the `permissions` claim (optional; this example also accepts `read:orders` in `scope`).

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/laravel
composer install
cp .env.example .env              # set FAABLE_AUTH_DOMAIN and FAABLE_AUTH_AUDIENCE
php artisan key:generate
php artisan serve --port=${PORT:-8000}   # http://localhost:8000
```

Without PHP installed, the same steps with Docker:

```bash
docker run --rm -v "$PWD":/app -w /app composer:2 composer install
cp .env.example .env              # set FAABLE_AUTH_DOMAIN and FAABLE_AUTH_AUDIENCE
docker run --rm -v "$PWD":/app -w /app composer:2 php artisan key:generate
docker run --rm -it -p 8000:8000 -v "$PWD":/app -w /app composer:2 php artisan serve --host=0.0.0.0 --port=8000
```

`php artisan serve` takes its configuration from `.env` and ignores variables exported in your shell, unless you add `--no-reload`.

## Configuration

| Variable                     | Required | Description                                                                         |
| ---------------------------- | -------- | ----------------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`         | Yes      | Your tenant's domain, with or without `https://`, such as `acme.auth.faable.link`   |
| `FAABLE_AUTH_AUDIENCE`       | Yes      | Your API's identifier. Tokens issued for any other audience are refused with `401`  |
| `PORT`                       | No       | Port for `php artisan serve --port=${PORT:-8000}`. Default `8000`                   |
| `FAABLE_AUTH_JWKS_CACHE_TTL` | No       | Seconds the tenant's public keys stay cached. Default `3600`                        |
| `APP_KEY`                    | Yes      | Laravel's key, set by `php artisan key:generate`                                    |
| `CACHE_STORE`                | No       | Where the JWKS is cached. `.env.example` uses `file`, so no database is needed      |

## Try it

| Route              | Needs                                          | Answers                         |
| ------------------ | ---------------------------------------------- | ------------------------------- |
| `GET /api/public`  | Nothing                                        | `200 { message }`               |
| `GET /api/private` | Any valid access token for your API            | `200 { sub, scope, ... }`       |
| `GET /api/orders`  | `read:orders` in the `scope` or `permissions`  | `200 { orders, sub }`, or `403` |

```bash
curl -i http://localhost:8000/api/public                                         # 200
curl -i http://localhost:8000/api/private                                        # 401
curl -i http://localhost:8000/api/private -H "Authorization: Bearer $TOKEN"      # 200
curl -i http://localhost:8000/api/orders  -H "Authorization: Bearer $TOKEN"      # 200 or 403
```

Get a `$TOKEN` by signing in with one of the frontend examples (with `FAABLE_AUTH_AUDIENCE` set), or as a machine with the [`m2m-client-credentials`](../m2m-client-credentials) example.

**Without a tenant:** the repo ships a mock issuer and a check script that runs 16 cases (expired, wrong issuer, wrong audience, wrong key, `alg: none`, look-alike scope...). From the repo root:

```bash
node scripts/mock-issuer.mjs &                                    # mock tenant on http://127.0.0.1:4010
(cd laravel && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com \
  php artisan serve --port=8000 --no-reload) &
node scripts/check-api.mjs http://127.0.0.1:8000                  # all 16 checks passed
```

## How it works

- [`app/Http/Middleware/VerifyFaableToken.php`](app/Http/Middleware/VerifyFaableToken.php): `faable.auth`. `JWT::decode` with a `CachedKeySet` (signature, `exp`, `nbf`), then the `RS256`, `iss` and `aud` checks; the claims go to `$request->attributes->get('faable_claims')`.
- [`app/Http/Middleware/EnsureFaableScope.php`](app/Http/Middleware/EnsureFaableScope.php): `faable.scope:<scope>`, the `403` check on `scope` and `permissions`.
- [`routes/api.php`](routes/api.php): the three routes; [`bootstrap/app.php`](bootstrap/app.php) registers them and the two middleware aliases.
- [`config/faable.php`](config/faable.php): turns the domain into the issuer URL (`https://`, no trailing slash); [`config/cors.php`](config/cors.php): CORS for `api/*`.

## Learn more

- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens): the guide this example follows
- [APIs](https://faable.com/docs/auth/apis): identifier, permissions and token dialect
- [Client Credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials): get a token for this API from a service
- [Express example](../express): the same API on Node.js
