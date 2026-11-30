# Faable Auth + Spring Boot resource server (JWT) example

A Spring Boot API that validates Faable Auth access tokens (JWT, RS256, JWKS) as an OAuth 2.0
resource server and requires a scope per route.
Spring Boot 4.2 · Spring Security 7.2 · Java 21+ · Maven

## What it shows

- `spring-boot-starter-security-oauth2-resource-server` with a `JwtDecoder` built from your tenant
  domain: keys from `<issuer>/.well-known/jwks.json` (resolved by `kid`, cached), algorithm pinned to `RS256`.
- An **audience validator**. Spring checks `iss` and `exp` but not `aud` by default, so without it a
  token issued for another API, or a userinfo-only token, would be accepted.
- `scope` and `permissions` (space-separated strings) mapped to `SCOPE_*` authorities, so
  `hasAuthority("SCOPE_read:orders")` accepts either one.
- `401` with `WWW-Authenticate: Bearer` / `error="invalid_token"` and `403` with
  `error="insufficient_scope"`, plus RFC 9728 metadata at `/.well-known/oauth-protected-resource`.

## Requirements

- Java 21 or later (Maven comes with the wrapper, `./mvnw`).
- A Faable Auth tenant with an [API](https://faable.com/docs/auth/apis) registered in the
  [dashboard](https://dashboard.faable.com). Its **identifier** (for example
  `https://api.example.com`) is the audience this service accepts. Add a `read:orders` permission
  to it to try `/api/orders`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/spring-boot

cp .env.example .env   # then fill in your tenant's values
./mvnw spring-boot:run
```

The API listens on <http://localhost:8000>. `.env` is read through `spring.config.import`;
environment variables of the same name take precedence.

## Configuration

| Variable               | Required | Description                                                               |
| ---------------------- | -------- | ------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`   | Yes      | Your tenant's domain, with or without protocol: `acme.auth.faable.link`   |
| `FAABLE_AUTH_AUDIENCE` | Yes      | Your API's identifier. Tokens issued for any other audience are refused   |
| `PORT`                 | No       | Port to listen on. Default `8000`                                         |

The issuer is `https://<FAABLE_AUTH_DOMAIN>` (no trailing slash). The application refuses to start
if either required variable is missing.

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
# 401, WWW-Authenticate: Bearer resource_metadata="..."

curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:8000/api/private
# 200 {"sub":"user_...","scope":"...", ...}

curl -i -H "Authorization: Bearer $ACCESS_TOKEN" http://localhost:8000/api/orders
# 200 {"orders":[...]} or 403, WWW-Authenticate: Bearer error="insufficient_scope", ...
```

Get `$ACCESS_TOKEN` from any frontend example in this repo (set its audience to your API's
identifier), or with the [client credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials).

Without a tenant, test it against the repo's mock issuer, which runs the same 16 checks (bad
signature, unknown `kid`, `alg: none`, expired, wrong issuer, wrong audience, look-alike scope...)
used for every API example here:

```bash
# from the repo root, in three terminals
node scripts/mock-issuer.mjs
(cd spring-boot && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com ./mvnw spring-boot:run)
node scripts/check-api.mjs http://127.0.0.1:8000
```

Unit tests: `./mvnw verify`.

## How it works

- [`SecurityConfig.java`](src/main/java/com/faable/examples/api/SecurityConfig.java) - the filter
  chain, the `JwtDecoder` (JWKS, RS256, issuer + audience + `exp` validators), the scope/permissions
  authorities converter and CORS (any origin, `Authorization` header, no cookies).
- [`ApiController.java`](src/main/java/com/faable/examples/api/ApiController.java) - the three routes.
- [`application.properties`](src/main/resources/application.properties) - maps the environment
  variables to `faable.auth.*`.

## Learn more

- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [APIs](https://faable.com/docs/auth/apis) and [Roles & permissions](https://faable.com/docs/auth/roles-and-permissions)
- [OAuth 2.0 flows](https://faable.com/docs/auth/oauth-flows)
- [Spring Security: OAuth 2.0 Resource Server JWT](https://docs.spring.io/spring-security/reference/servlet/oauth2/resource-server/jwt.html)
