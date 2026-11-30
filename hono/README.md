# Faable Auth + Hono example

A Hono API that validates Faable Auth JWT access tokens (RS256 signature against the tenant's JWKS, issuer, audience, expiry) and enforces scopes per route.
Hono 4 · TypeScript · [`jose`](https://github.com/panva/jose) 6 · runs on Node.js 22+ with `@hono/node-server`

## What it shows

- A `checkJwt` middleware that verifies the `Authorization: Bearer` token locally, with the JWKS cached by `jose`: no call to Faable per request.
- A `requireScope('read:orders')` middleware that reads `scope` and `permissions` as space-separated strings, never as substrings.
- `401` with `WWW-Authenticate: Bearer error="invalid_token"` for a bad token, `403` with `error="insufficient_scope"` for a missing scope.
- The verified claims typed in the context: `c.get('auth').sub`.
- Web-standard code: the app itself runs unchanged on Node.js, Bun, Deno and Cloudflare Workers (see [Other runtimes](#other-runtimes)).

## Requirements

- Node.js 22 or later.
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), under **Auth → APIs**, create an API:
  - **Identifier**: `https://api.example.com` (any URL or URN; it becomes the token's `aud`). Use the same value as `FAABLE_AUTH_AUDIENCE`.
  - **Permissions**: add `read:orders`.
  - **Token dialect**: `access_token_authz` if you want the `permissions` claim (optional; this example also accepts `read:orders` in `scope`).

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/hono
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
(cd hono && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com npm run dev) &
node scripts/check-api.mjs http://127.0.0.1:8000                  # all 16 checks passed
```

## How it works

- [`src/auth.ts`](src/auth.ts): `checkJwt` verifies the token with `jose` (`createRemoteJWKSet` + `jwtVerify` with `issuer`, `audience` and `algorithms: ['RS256']`); `requireScope` authorizes per route.
- [`src/app.ts`](src/app.ts): the Hono app, its three routes and CORS. No Node-specific code.
- [`src/server.ts`](src/server.ts): serves the app on Node.js with `@hono/node-server`.
- [`src/config.ts`](src/config.ts): reads `.env` and turns the domain into the issuer URL (`https://`, no trailing slash).

**Why `jose` and not `hono/jwk`?** Hono's built-in JWK middleware does take a `jwks_uri` and checks `iss` and `aud`, but it downloads the JWKS on every request instead of caching it. `jose`'s `createRemoteJWKSet` caches the keys and refetches only when a token arrives with a new `kid` (key rotation), and it uses Web Crypto, so it runs on every runtime Hono runs on.

## Other runtimes

`src/app.ts` and `src/auth.ts` only use web standards. To run the same app elsewhere, replace `src/server.ts`:

- **Bun**: `export default { port: 8000, fetch: app.fetch }`
- **Deno**: `Deno.serve({ port: 8000 }, app.fetch)`
- **Cloudflare Workers**: `export default app`, with the `nodejs_compat` flag so `process.env` is available (or read the two variables from `c.env` instead).

This example is tested on Node.js only.

## Learn more

- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens): the four checks this example implements
- [APIs](https://faable.com/docs/auth/apis): identifier, permissions and token dialect
- [Client Credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials): get a token for this API from a service
- [Hono middleware guide](https://hono.dev/docs/guides/middleware)
- [Express example](../express): the same API on Express
