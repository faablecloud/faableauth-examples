# Faable Auth + Remix 3 example

A Remix 3 app that signs users in with Faable Auth on the server: Authorization Code + PKCE, the session in an encrypted `HttpOnly` cookie, a route protected with `requireAuth()`, and an API called from a form action with the user's access token. Server-rendered HTML and plain forms, no browser JavaScript.
Remix 3 · Node.js 24 · `@faable/auth-js` 3

This is Remix 3, the framework published today as the `remix` package. If your app is on Remix v2 (`@remix-run/react`, loaders and actions), it continues as React Router framework mode: see [`../react-router`](../react-router).

## What it shows

- Typed routes in [`app/routes.ts`](app/routes.ts) and one controller whose `login`, `callback` and `logout` actions hand `context.request` to `@faable/auth-js` and return its `Response` (redirect plus `Set-Cookie`). `state`, `nonce` and the PKCE verifier live in a short-lived encrypted cookie; the `id_token` is verified against the tenant JWKS.
- The session in an encrypted `HttpOnly`, `SameSite=Lax` cookie: no token in `localStorage` or in the page.
- A custom auth scheme for `remix/middleware/auth`, so `context.auth` holds the signed-in user on every request, and `requireAuth()` on `/dashboard` redirecting anonymous visitors to `/login?returnTo=%2Fdashboard`.
- "Call API" as a `POST` form: the action calls `${API_URL}/api/private` with the access token, refreshing it first when it is about to expire.
- Sign out through the tenant's `/logout`, so the SSO session ends too.

## Requirements

- Node.js 24.3 or later (what Remix 3 needs).
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), create a **Single Page App** client (PKCE only, no secret) or a **Regular Web App** client (then set `FAABLE_AUTH_CLIENT_SECRET`), and set:
  - **Allowed Callback URLs**: `http://localhost:44100/callback`
  - **Allowed Logout URLs**: `http://localhost:44100/`
- Optional, for "Call API": an API under **Auth → APIs** with the identifier you put in `FAABLE_AUTH_AUDIENCE` (e.g. `https://api.example.com`), and one of the API examples of this repo (for instance [`../express`](../express)) running on `http://localhost:8000`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/remix
npm install
cp .env.example .env   # set domain, client id and a secret: openssl rand -base64 32
npm run dev            # http://localhost:44100, restarts on change
```

For production: `npm start`. Remix 3 runs TypeScript directly (`--import remix/node-tsx`), so there is no build step; `npm run typecheck` runs `tsc`.

## Configuration

| Variable | Required | Description |
|---|---|---|
| `FAABLE_AUTH_DOMAIN` | Yes | Tenant domain, with or without `https://`, such as `acme.auth.faable.link` |
| `FAABLE_AUTH_CLIENT_ID` | Yes | The client id |
| `FAABLE_AUTH_CLIENT_SECRET` | No | Only for a confidential (Regular Web App) client. A Single Page App client uses PKCE alone |
| `FAABLE_AUTH_SECRET` | Yes | At least 32 characters; encrypts the session cookie. Changing it signs everyone out |
| `FAABLE_AUTH_BASE_URL` | Yes | The origin the browser uses: `http://localhost:44100`. The `redirect_uri` is this plus `/callback` |
| `FAABLE_AUTH_AUDIENCE` | No | Your API identifier. Without it the access token is not accepted by the API examples |
| `API_URL` | No | Base URL of an API example. Default `http://localhost:8000` |
| `PORT` | No | Default `44100` |

`npm run dev` and `npm start` load `.env` with Node's `--env-file-if-exists`; variables already set in the environment win.

## Try it

1. Open http://localhost:44100/dashboard while signed out. `requireAuth()` redirects to `/login?returnTo=%2Fdashboard`, which redirects to `https://<domain>/authorize?client_id=…&redirect_uri=http%3A%2F%2Flocalhost%3A44100%2Fcallback&code_challenge=…&code_challenge_method=S256&audience=…`.
2. Log in. `/callback` sets the `faable_session` cookie (`HttpOnly`, `SameSite=Lax`) and sends you back to `/dashboard`, which prints the claims of your verified `id_token`.
3. On `/`, click **Call API**. The action calls the API with your access token and the page prints, e.g., `{ "url": "http://localhost:8000/api/private", "status": 200, "body": { "sub": "user_…", ... } }`. Without `FAABLE_AUTH_AUDIENCE` the API answers `401`.
4. Click **Sign out**: the cookie is cleared, the browser goes through the tenant's `/logout` and lands on `/` signed out.

`npx remix routes --table` lists the six routes.

## How it works

Why `@faable/auth-js/server`: it is the framework-neutral name of the server client (the same module as `@faable/auth-js/nextjs`), which only takes a Web `Request` and returns a Web `Response` (`handleLogin`, `handleCallback`, `handleLogout`, `getSession`, `getAccessToken`), which is what a Remix action receives and returns, and nothing in that path imports Next.js. It keeps the tokens in its own encrypted cookie, so this app does not need `remix/session`. Remix's own `remix/auth` (`createOIDCAuthProvider()`) is an alternative this example does not use.

- [`app/auth.ts`](app/auth.ts): `createFaableAuth()` with this app's routes and the audience.
- [`app/middleware.ts`](app/middleware.ts): the `faable-session` auth scheme (`getSession(request)`) behind `auth()`, and `requireAuth()` with a redirect to sign in.
- [`app/actions/controller.tsx`](app/actions/controller.tsx): the actions: pages, the login round-trip, and "Call API" with `getAccessToken(request)`, forwarding its refreshed `Set-Cookie`.
- [`app/router.ts`](app/router.ts): `createRouter({ middleware: [loadAuth, render()] })`.

## Learn more

- [Next.js on the server](https://faable.com/docs/auth/quickstart/nextjs-server-side): the guide for the server client, whose handlers and session this example uses
- [Authorization Code with PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [RP-initiated and back-channel logout](https://faable.com/docs/auth/oidc/logout)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens) in your API
- Remix 3 docs ship with the package: `node_modules/remix/INDEX.md`, and the [auth middleware README](https://github.com/remix-run/remix/tree/main/packages/auth-middleware)
