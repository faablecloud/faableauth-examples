# Faable Auth + Fastify example

A Fastify API that validates Faable Auth JWT access tokens (RS256 signature against the tenant's JWKS, issuer, audience, expiry) and enforces scopes per route.
Fastify 5 · TypeScript · [`@faable/auth-sdk`](https://www.npmjs.com/package/@faable/auth-sdk) 2 · Node.js 22+

## What it shows

- The `@faable/auth-sdk/fastify` plugin: `app.faableAuth()` protects a route and puts the caller in `req.user`. Tokens are verified locally, with the tenant's keys cached: no call to Faable per request.
- A `requireScope('read:orders')` hook that reads `scope` and `permissions` as space-separated strings, never as substrings.
- `401` for a bad token, `403` for a missing scope, both with `WWW-Authenticate`.
- Tokens requested without an audience (`aud` = `<issuer>/userinfo`) are rejected, and the algorithm is pinned to `RS256`.
- CORS open to any origin, so the frontend examples in this repo can call it.

## Requirements

- Node.js 22 or later.
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), under **Auth → APIs**, create an API:
  - **Identifier**: `https://api.example.com` (any URL or URN; it becomes the token's `aud`). Use the same value as `FAABLE_AUTH_AUDIENCE`.
  - **Permissions**: add `read:orders`.
  - **Token dialect**: `access_token_authz` if you want the `permissions` claim (optional; this example also accepts `read:orders` in `scope`).

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/fastify
npm install
cp .env.example .env   # set FAABLE_AUTH_DOMAIN and FAABLE_AUTH_AUDIENCE
npm run dev            # http://localhost:8000, reloads on change
```

For production: `npm run build && npm start`.

## Configuration

| Variable               | Required | Description                                                                              |
| ---------------------- | -------- | ---------------------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`   | Yes      | Your tenant's domain, with or without `https://`, such as `acme.auth.faable.link`        |
| `FAABLE_AUTH_AUDIENCE` | Yes      | Your API's identifier. Tokens issued for any other audience are refused with `401`       |
| `PORT`                 | No       | Port to listen on. Default `8000`                                                        |

Variables already set in the environment take precedence over `.env`.

## Try it

| Route              | Needs                                          | Answers                       |
| ------------------ | ---------------------------------------------- | ----------------------------- |
| `GET /api/public`  | Nothing                                        | `200 { message }`             |
| `GET /api/private` | Any valid access token for your API            | `200 { sub, scope, ... }`     |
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
(cd fastify && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com npm run dev) &
node scripts/check-api.mjs http://127.0.0.1:8000                  # all 16 checks passed
```

## How it works

- [`src/server.ts`](src/server.ts): registers the plugin, then the three routes and CORS.
- [`src/scope.ts`](src/scope.ts): `requireScope` authorizes per route. On an API with the `access_token_authz` dialect you can drop it and use `app.faableAuth({ permissions: ['read:orders'] })`.
- [`src/config.ts`](src/config.ts): reads `.env`.

## Learn more

- [Fastify quickstart](https://faable.com/docs/auth/quickstart/fastify): the guide this example follows
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens): the four checks, explained
- [APIs](https://faable.com/docs/auth/apis): identifier, permissions and token dialect
- [Client Credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials): get a token for this API from a service
- [Express example](../express): the same API on Express
