# Faable Auth + Ruby on Rails example

A Rails API-only app that validates Faable Auth JWT access tokens against your tenant's JWKS and enforces scopes with a controller concern.
Rails 8.1 (API-only) · ruby-jwt 3.3 (`jwks:` loader) · rack-cors 3 · Ruby 3.2+

## What it shows

- `before_action :authenticate!` from the [`Authenticatable`](app/controllers/concerns/authenticatable.rb)
  concern: reads `Authorization: Bearer <token>`, verifies the RS256 signature with the key matching
  the token's `kid`, and checks `iss`, `aud` and `exp`. Fails with `401`.
- A JWKS loader for ruby-jwt's `jwks:` option that caches `<issuer>/.well-known/jwks.json` and
  re-fetches it when a token shows an unknown `kid` (key rotation), at most once every 5 minutes.
- `require_scope!("read:orders")`: accepts the scope in either `scope` or `permissions`
  (space-separated strings, split, never substring-matched). Fails with `403`.
- RFC 6750 `WWW-Authenticate` headers: `Bearer`, `Bearer error="invalid_token"`,
  `Bearer error="insufficient_scope", scope="read:orders"`.
- CORS open to any origin with `rack-cors`, so any frontend example in this repo can call it.

| Route              | Access                                                        |
| ------------------ | ------------------------------------------------------------- |
| `GET /api/public`  | Public                                                        |
| `GET /api/private` | Any valid access token for this API                           |
| `GET /api/orders`  | A token granting `read:orders` in `scope` or `permissions`    |

## Requirements

- Ruby 3.2 or later and Bundler
- A [Faable Auth](https://faable.com/docs/auth/get-started) tenant with an
  [API](https://faable.com/docs/auth/apis) registered in it (dashboard: **Auth → APIs**). Its
  **identifier** (for example `https://api.example.com`) is `FAABLE_AUTH_AUDIENCE`. To try
  `/api/orders`, add a `read:orders` permission to that API and grant it to your user through a role.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/rails

bundle install

cp .env.example .env   # then set your tenant's domain and API identifier
bin/rails server       # http://127.0.0.1:8000
```

In development, `.env` is loaded by the `dotenv` gem. In production, set the variables in the
environment, plus `SECRET_KEY_BASE` (generate one with `bin/rails secret`), and start Puma directly:

```bash
RAILS_ENV=production bundle exec puma -C config/puma.rb   # listens on 0.0.0.0:${PORT:-8000}
```

The production config keeps the Rails defaults `assume_ssl` and `force_ssl`: it expects to run
behind a proxy that terminates TLS.

## Configuration

Set these in `.env` (development) or in the environment:

| Variable               | Required        | Description                                                                                          |
| ---------------------- | --------------- | ---------------------------------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`   | Yes             | Your tenant's domain, with or without the protocol: `acme.auth.faable.link` or `https://acme.auth.faable.link` |
| `FAABLE_AUTH_AUDIENCE` | Yes             | The identifier of your API. Tokens issued for any other audience are refused                         |
| `PORT`                 | No              | Port Puma listens on. Defaults to `8000`                                                             |
| `SECRET_KEY_BASE`      | Production only | Required by Rails in production (`bin/rails secret`); this app signs nothing with it                 |

The app refuses to boot when `FAABLE_AUTH_DOMAIN` or `FAABLE_AUTH_AUDIENCE` is missing.

## Try it

```bash
curl -i http://127.0.0.1:8000/api/public
# 200 {"message":"Public endpoint: no token needed."}

curl -i http://127.0.0.1:8000/api/private
# 401, WWW-Authenticate: Bearer

curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://127.0.0.1:8000/api/private
# 200 {"message":"You sent a valid access token.","sub":"user_...","scope":"...","permissions":"..."}

curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://127.0.0.1:8000/api/orders
# 200 {"orders":[...],"sub":"..."} with read:orders, otherwise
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
(cd rails && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com bin/rails server) &
node scripts/check-api.mjs http://127.0.0.1:8000
```

## How it works

- [`lib/faable_auth.rb`](lib/faable_auth.rb): normalizes the issuer, holds the cached JWKS loader,
  and calls `JWT.decode` with `algorithms: ["RS256"]` (pinned in code, never read from the token),
  `iss`, `aud` and the required claims.
- [`app/controllers/concerns/authenticatable.rb`](app/controllers/concerns/authenticatable.rb):
  `authenticate!`, `require_scope!`, `current_claims` and the `401`/`403` responses.
- [`app/controllers/api/`](app/controllers/api/) and [`config/routes.rb`](config/routes.rb): the
  three routes, each declaring what it needs with `before_action`.
- [`config/initializers/faable_auth.rb`](config/initializers/faable_auth.rb) and
  [`config/initializers/cors.rb`](config/initializers/cors.rb): configuration from the environment
  and the CORS policy.

## Learn more

- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [APIs: identifiers and permissions](https://faable.com/docs/auth/apis)
- [Roles and permissions](https://faable.com/docs/auth/roles-and-permissions)
- [Client credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials)
- [ruby-jwt: JSON Web Key Set](https://github.com/jwt/ruby-jwt#json-web-key-jwk)
