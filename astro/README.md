# Faable Auth + Astro example

An Astro app with on-demand rendering that runs the Faable Auth login on the server: Authorization Code + PKCE, the session in an encrypted `HttpOnly` cookie, middleware that protects routes, and an Astro Action that calls an API with the user's access token.
Astro 7 · `@astrojs/node` 11 · `@faable/auth-js` 3 (server client)

## What it shows

- One catch-all endpoint, [`src/pages/auth/[...faable].ts`](src/pages/auth/%5B...faable%5D.ts), that mounts `/auth/login`, `/auth/callback`, `/auth/logout` and `/auth/backchannel-logout` (PKCE with `state` and `nonce`, `id_token` verified against the tenant JWKS).
- [`src/middleware.ts`](src/middleware.ts) reading the session into `Astro.locals.session`, refreshing the access token when it is about to expire, and sending anonymous visitors of `/dashboard` to the login with `returnTo` set.
- Pages rendered for the right user on the server; the browser never sees a token.
- "Call API" as an [Astro Action](https://docs.astro.build/en/guides/actions/) submitted by a plain HTML form: the server calls `/api/private` of any API example in this repo with the access token.
- Sign out through the tenant's `/logout`, so the SSO session ends too.

## Requirements

- Node.js 22.23 or later (what Astro 7 requires).
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), create a **Regular Web App** client (then set `FAABLE_AUTH_CLIENT_SECRET`) or a **Single Page App** client (PKCE only, leave the secret empty), and set:
  - **Allowed Callback URLs**: `http://localhost:4321/auth/callback`
  - **Allowed Logout URLs**: `http://localhost:4321/`
  - **Back-channel logout URI** (optional, needs a URL the tenant can reach, not `localhost`): `https://<your-app>/auth/backchannel-logout`
- Optional, for "Call API": an API under **Auth → APIs** with the identifier you put in `FAABLE_AUTH_AUDIENCE` (e.g. `https://api.example.com`), and one of the API examples of this repo running on `http://localhost:8000`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/astro
npm install
cp .env.example .env   # set domain, client id and a secret: openssl rand -base64 32
npm run dev            # http://localhost:4321
```

For production:

```bash
npm run build                                    # astro check + astro build
node --env-file=.env ./dist/server/entry.mjs     # or set the variables in the environment
```

The variables are read when the server runs, not when it is built.

## Configuration

Declared in [`astro.config.mjs`](astro.config.mjs) with Astro's typed env schema and read from `astro:env/server`, so they are validated and never bundled for the browser.

| Variable | Required | Description |
|---|---|---|
| `FAABLE_AUTH_DOMAIN` | Yes | Tenant domain, with or without `https://`, such as `acme.auth.faable.link` |
| `FAABLE_AUTH_CLIENT_ID` | Yes | The client id |
| `FAABLE_AUTH_CLIENT_SECRET` | No | Only for a confidential (Regular Web App) client |
| `FAABLE_AUTH_SECRET` | Yes | At least 32 characters; encrypts the session cookie. Changing it signs everyone out |
| `FAABLE_AUTH_BASE_URL` | No | The origin the browser uses. Default `http://localhost:4321` |
| `FAABLE_AUTH_AUDIENCE` | No | Your API identifier. Without it the access token is not accepted by the API examples |
| `API_URL` | No | Base URL of an API example. Default `http://localhost:8000` |

## Try it

1. Open http://localhost:4321/dashboard while signed out. The middleware redirects you to `/auth/login?returnTo=%2Fdashboard`, which redirects to your tenant (`https://<domain>/authorize?...&code_challenge_method=S256`).
2. Log in. `/auth/callback` sets the `faable_session` cookie (`HttpOnly`, `SameSite=Lax`) and sends you back to `/dashboard`, which prints the claims of your verified `id_token`.
3. Click **Call API**. The form posts to the `callApi` action, which calls the API with your access token and shows, e.g., `{ "status": 200, "body": { "sub": "user_…", ... } }`. Without `FAABLE_AUTH_AUDIENCE` the API answers `401`.
4. Click **Sign out**: the cookie is cleared, the browser goes through the tenant's `/logout` and lands on `/` signed out.

## How it works

- [`src/lib/faable-auth.ts`](src/lib/faable-auth.ts): `createFaableAuth()` configured from `astro:env/server`.
- [`src/pages/auth/[...faable].ts`](src/pages/auth/%5B...faable%5D.ts): `GET` and `POST` forward the `Request` to `faableAuth.handlers`.
- [`src/middleware.ts`](src/middleware.ts): `faableAuth.getAccessToken(context.request)` puts the session on `Astro.locals`, appends the refreshed cookie when a refresh happened, and protects `/dashboard`.
- [`src/actions/index.ts`](src/actions/index.ts) and [`src/pages/dashboard.astro`](src/pages/dashboard.astro): the server-side API call and the protected page.

**Why `@faable/auth-js/nextjs` in an Astro app?** The server client is published under the `/nextjs` entry point, but it is built on web-standard `Request`/`Response`: the route handlers take a `Request` and return a `Response`, and `getSession(request)` / `getAccessToken(request)` read the `Cookie` header of the `Request` they are given. Only two calls reach into Next.js: `faableAuth.middleware()` (imports `next/server` for `NextResponse`) and `getSession()` / `getAccessToken()` called with **no** argument (imports `next/headers`). This app never calls those, so `next` is not installed. Its optional peer dependency on `next` is only for Next.js apps.

## Learn more

- [Next.js on the server](https://faable.com/docs/auth/quickstart/nextjs-server-side): the guide for the same server client (`createFaableAuth`, handlers, sessions, `onLogin`)
- [Authorization Code + PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [RP-initiated and back-channel logout](https://faable.com/docs/auth/oidc/logout)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens) in your API
