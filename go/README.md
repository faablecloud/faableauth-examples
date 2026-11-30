# Faable Auth + Go (net/http) JWT example

A Go API that validates Faable Auth access tokens (JWT, RS256, JWKS) with standard-library
middleware and enforces a scope per route.
Go 1.25+ · `net/http` method routing · `golang-jwt/jwt` v5 · `MicahParks/keyfunc` v3

## What it shows

- An auth middleware that verifies the RS256 signature against your tenant's JWKS (keys resolved by
  `kid`, cached and refreshed in the background), plus `iss`, `aud` and `exp`.
- The algorithm pinned to `RS256` in code, so `alg: none` or a swapped algorithm is refused.
- A scope middleware that checks `scope` **or** `permissions` (space-separated, exact match).
- `401` with `WWW-Authenticate: Bearer` and `403` with `error="insufficient_scope"`, as RFC 6750 asks.
- Routes on the Go 1.22+ `http.ServeMux` patterns (`GET /api/orders`), no router library.

## Requirements

- Go 1.25 or later.
- A Faable Auth tenant with an [API](https://faable.com/docs/auth/apis) registered in the
  [dashboard](https://dashboard.faable.com). Its **identifier** (for example
  `https://api.example.com`) is the audience this service accepts. Add a `read:orders` permission
  to it to try `/api/orders`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/go

cp .env.example .env   # then fill in your tenant's values
set -a; source .env; set +a
go run .
```

The API listens on <http://localhost:8000>.

## Configuration

| Variable               | Required | Description                                                                                   |
| ---------------------- | -------- | --------------------------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`   | Yes      | Your tenant's domain, with or without protocol: `acme.auth.faable.link`                       |
| `FAABLE_AUTH_AUDIENCE` | Yes      | Your API's identifier. Tokens issued for any other audience are refused                       |
| `PORT`                 | No       | Port to listen on. Default `8000`                                                             |

The issuer is `https://<FAABLE_AUTH_DOMAIN>` (no trailing slash) and the keys are read from
`<issuer>/.well-known/jwks.json`.

## Try it

| Route              | Access                                                        |
| ------------------ | ------------------------------------------------------------- |
| `GET /api/public`  | No token                                                      |
| `GET /api/private` | Any valid access token for your API; returns its claims       |
| `GET /api/orders`  | A token with `read:orders` in `scope` or `permissions`, else `403` |

```bash
curl -i http://localhost:8000/api/public
# 200 {"message":"Public route: no token needed."}

curl -i http://localhost:8000/api/private
# 401, WWW-Authenticate: Bearer

curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:8000/api/private
# 200 {"sub":"user_...","scope":"...", ...}

curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:8000/api/orders
# 200 {"orders":[...]} or 403, WWW-Authenticate: Bearer error="insufficient_scope", scope="read:orders"
```

Get `$ACCESS_TOKEN` from any frontend example in this repo (set its audience to your API's
identifier), or with the [client credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials).

Without a tenant, test it against the repo's mock issuer, which runs the same 16 checks (bad
signature, unknown `kid`, `alg: none`, expired, wrong issuer, wrong audience, look-alike scope...)
used for every API example here:

```bash
# from the repo root, in three terminals
node scripts/mock-issuer.mjs
(cd go && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com go run .)
node scripts/check-api.mjs http://127.0.0.1:8000
```

Unit tests: `go test ./...`.

## How it works

- [`auth.go`](auth.go) - the `Verifier` (JWKS via `keyfunc`, parser pinned to RS256 with issuer,
  audience and expiry), the `RequireAuth` and `RequireScope` middlewares.
- [`main.go`](main.go) - configuration, the three routes and CORS (any origin, `Authorization` header, no cookies).

A token requested without an `audience` has `aud = <issuer>/userinfo`; the audience check rejects it.

## Learn more

- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [APIs](https://faable.com/docs/auth/apis) and [Roles & permissions](https://faable.com/docs/auth/roles-and-permissions)
- [OAuth 2.0 flows](https://faable.com/docs/auth/oauth-flows)
- [golang-jwt/jwt](https://github.com/golang-jwt/jwt) and [MicahParks/keyfunc](https://github.com/MicahParks/keyfunc)
