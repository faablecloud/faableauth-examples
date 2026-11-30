# Faable Auth + ASP.NET Core JWT Bearer example

An ASP.NET Core minimal API that validates Faable Auth access tokens (JWT, RS256, JWKS) with
`Microsoft.AspNetCore.Authentication.JwtBearer` and requires a scope on one route.
.NET 11 (the current release, STS) · ASP.NET Core minimal APIs · `Microsoft.AspNetCore.Authentication.JwtBearer` 11.0.0

If you need the long-term-support release, change `net11.0` to `net10.0` in
[`FaableAuthApi.csproj`](FaableAuthApi.csproj) (and the package to `10.0.*`, the image tags to
`10.0`). The code is the same on both.

## What it shows

- `AddJwtBearer` pointed at your tenant: the JWKS comes from OpenID discovery, keys are resolved by
  `kid` and cached, and `iss`, `aud` and `exp` are checked.
- The algorithm pinned to `RS256` (`ValidAlgorithms`), so `alg: none` or a swapped algorithm is refused.
- `MapInboundClaims = false`, so `sub`, `scope` and `permissions` keep their names in `HttpContext.User`.
- A `read:orders` authorization policy that checks `scope` **or** `permissions` (split on
  whitespace, exact match, never a substring).
- `401` with `WWW-Authenticate: Bearer` and `403` with `error="insufficient_scope"`, as RFC 6750 asks.

## Requirements

- The [.NET 11 SDK](https://dotnet.microsoft.com/download), or Docker (see below).
- A Faable Auth tenant with an [API](https://faable.com/docs/auth/apis) registered in the
  [dashboard](https://dashboard.faable.com). Its **identifier** (for example
  `https://api.example.com`) is the audience this service accepts. Add a `read:orders` permission
  to it to try `/api/orders`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/dotnet

cp .env.example .env   # then fill in your tenant's values
set -a; source .env; set +a
dotnet run
```

The API listens on <http://localhost:8000>.

With Docker instead of the SDK:

```bash
docker build -t faableauth-dotnet .
docker run --rm -p 8000:8000 --env-file .env faableauth-dotnet
```

## Configuration

| Variable               | Required | Description                                                             |
| ---------------------- | -------- | ----------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`   | Yes      | Your tenant's domain, with or without protocol: `acme.auth.faable.link` |
| `FAABLE_AUTH_AUDIENCE` | Yes      | Your API's identifier. Tokens issued for any other audience are refused |
| `PORT`                 | No       | Port to listen on. Default `8000`                                       |

The issuer is `https://<FAABLE_AUTH_DOMAIN>` (no trailing slash). The keys are read from the
`jwks_uri` in `<issuer>/.well-known/openid-configuration`. Metadata over plain `http` is only
accepted when the domain itself is `http://...`, which is only the case for the local mock issuer.

## Try it

| Route              | Access                                                             |
| ------------------ | ------------------------------------------------------------------ |
| `GET /api/public`  | No token                                                           |
| `GET /api/private` | Any valid access token for your API; returns its claims            |
| `GET /api/orders`  | A token with `read:orders` in `scope` or `permissions`, else `403` |

```bash
curl -i http://localhost:8000/api/public
# 200 {"message":"Public route: no token needed."}

curl -i http://localhost:8000/api/private
# 401, WWW-Authenticate: Bearer

curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:8000/api/private
# 200 {"message":"...","sub":"user_...","scope":"...","permissions":...,"client_id":"..."}

curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:8000/api/orders
# 200 {"orders":[...],"sub":"..."} or 403, WWW-Authenticate: Bearer error="insufficient_scope", scope="read:orders"
```

To get `$ACCESS_TOKEN`, use any frontend example in this repo with its audience set to your API's
identifier, or the [client credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials).

Without a tenant, you can test against the repo's mock issuer. It runs the same 16 checks used for
every API example here (bad signature, unknown `kid`, `alg: none`, expired, wrong issuer, wrong
audience, look-alike scope...):

```bash
# from the repo root, in three terminals
node scripts/mock-issuer.mjs
(cd dotnet && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com dotnet run)
node scripts/check-api.mjs http://127.0.0.1:8000
```

The mock's issuer is `http://127.0.0.1:4010`, so the API must reach it at that address. If you run
the API in Docker, a container's `127.0.0.1` is not your machine. Run the mock and the check
inside the API container's network namespace instead:

```bash
# from the repo root
docker build -t faableauth-dotnet dotnet
docker run -d --name fa-api -p 8000:8000 \
  -e FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 -e FAABLE_AUTH_AUDIENCE=https://api.example.com faableauth-dotnet
docker run -d --name fa-mock --network container:fa-api -v "$PWD/scripts":/scripts:ro node:24-slim node /scripts/mock-issuer.mjs
docker run --rm --network container:fa-api -v "$PWD/scripts":/scripts:ro node:24-slim node /scripts/check-api.mjs http://127.0.0.1:8000
docker rm -f fa-mock fa-api
```

## How it works

- [`Program.cs`](Program.cs): configuration, `AddJwtBearer` (authority, RS256, issuer, audience,
  no claim mapping), the `read:orders` policy, CORS (any origin, `Authorization` header, no cookies)
  and the three routes.
- [`ScopeAuthorization.cs`](ScopeAuthorization.cs): `ScopeRequirement` and its handler (exact
  match after splitting `scope` and `permissions`), plus a result handler that adds
  `WWW-Authenticate: Bearer error="insufficient_scope"` to the `403`. JwtBearer sets the `401`
  header on its own but leaves the `403` without one.
- [`Dockerfile`](Dockerfile): a multi-stage build that runs on the `aspnet` runtime image as a
  non-root user.

A token requested without an `audience` has `aud = <issuer>/userinfo`, and the audience check
rejects it. `ClockSkew` is set to 30 seconds. The default is 5 minutes, which would accept a
token that expired a few minutes ago.

## Learn more

- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [APIs](https://faable.com/docs/auth/apis) and [Roles & permissions](https://faable.com/docs/auth/roles-and-permissions)
- [OAuth 2.0 flows](https://faable.com/docs/auth/oauth-flows)
- [Configure JWT bearer authentication in ASP.NET Core](https://learn.microsoft.com/aspnet/core/security/authentication/configure-jwt-bearer-authentication)
