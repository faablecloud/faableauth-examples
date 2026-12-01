# Faable Auth + React Router (Remix) example

A React Router framework-mode app with server-side rendering that signs users in with Faable Auth on the server: Authorization Code + PKCE, the session in an encrypted `HttpOnly` cookie, a route protected in its loader, and an API called from an action with the user's access token.
React Router 8 (framework mode, SSR) · React 19 · Vite 8 · `@faable/auth-js` 3

Remix v2 became React Router 7 framework mode, so this is also the example to follow for a Remix v2 app: once you have upgraded (`@remix-run/*` imports become `react-router` and `@react-router/*`), loaders, actions and resource routes work the same way. For Remix 3, the new framework published as `remix`, see [`../remix`](../remix).

## What it shows

- Resource routes `/login`, `/callback` and `/logout` that hand the loader's or action's `Request` to `@faable/auth-js` and return its `Response` (redirect plus `Set-Cookie`). `state`, `nonce` and the PKCE verifier live in a short-lived encrypted cookie; the `id_token` is verified against the tenant JWKS.
- The session in an encrypted `HttpOnly`, `SameSite=Lax` cookie: no token in `localStorage` or in page JavaScript, and loaders return only the user, never the tokens.
- `/dashboard` protected in its loader: a signed-out request gets `302 /login?returnTo=%2Fdashboard` before anything renders.
- "Call API" as a `<Form method="post">`: the action calls `${API_URL}/api/private` with the access token, refreshing it first when it is about to expire.
- Sign out through the tenant's `/logout`, so the SSO session ends too.

## Requirements

- Node.js 22.22 or later (what React Router 8 needs).
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), create a **Single Page App** client (PKCE only, no secret) or a **Regular Web App** client (then set `FAABLE_AUTH_CLIENT_SECRET`), and set:
  - **Allowed Callback URLs**: `http://localhost:5173/callback` (and `http://localhost:3000/callback` for `npm start`)
  - **Allowed Logout URLs**: `http://localhost:5173/` (and `http://localhost:3000/`)
- Optional, for "Call API": an API under **Auth → APIs** with the identifier you put in `FAABLE_AUTH_AUDIENCE` (e.g. `https://api.example.com`), and one of the API examples of this repo (for instance [`../express`](../express)) running on `http://localhost:8000`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/react-router
npm install
cp .env.example .env   # set domain, client id and a secret: openssl rand -base64 32
npm run dev            # http://localhost:5173
```

For production: `npm run build && npm start` (http://localhost:3000; set `FAABLE_AUTH_BASE_URL=http://localhost:3000`). The build does not need the variables; the server reads them when the first auth request comes in.

## Configuration

| Variable | Required | Description |
|---|---|---|
| `FAABLE_AUTH_DOMAIN` | Yes | Tenant domain, with or without `https://`, such as `acme.auth.faable.link` |
| `FAABLE_AUTH_CLIENT_ID` | Yes | The client id |
| `FAABLE_AUTH_CLIENT_SECRET` | No | Only for a confidential (Regular Web App) client. A Single Page App client uses PKCE alone |
| `FAABLE_AUTH_SECRET` | Yes | At least 32 characters; encrypts the session cookie. Changing it signs everyone out |
| `FAABLE_AUTH_BASE_URL` | Yes | The origin the browser uses: `http://localhost:5173` in dev. The `redirect_uri` is this plus `/callback` |
| `FAABLE_AUTH_AUDIENCE` | No | Your API identifier. Without it the access token is not accepted by the API examples |
| `API_URL` | No | Base URL of an API example. Default `http://localhost:8000` |

All of them are read on the server only (no `VITE_` prefix): the browser never sees them. [`app/auth.server.ts`](app/auth.server.ts) loads `.env` with Node's `process.loadEnvFile()`; variables already set in the environment win.

## Try it

1. Open http://localhost:5173/dashboard while signed out. The loader redirects to `/login?returnTo=%2Fdashboard`, which redirects to `https://<domain>/authorize?client_id=…&redirect_uri=http%3A%2F%2Flocalhost%3A5173%2Fcallback&code_challenge=…&code_challenge_method=S256&audience=…`.
2. Log in. `/callback` sets the `faable_session` cookie (`HttpOnly`, `SameSite=Lax`) and sends you back to `/dashboard`, which prints the claims of your verified `id_token`.
3. On `/`, click **Call API**. The action calls the API with your access token and the page prints, e.g., `{ "url": "http://localhost:8000/api/private", "status": 200, "body": { "sub": "user_…", ... } }`. Without `FAABLE_AUTH_AUDIENCE` the API answers `401`.
4. Click **Sign out**: the cookie is cleared, the browser goes through the tenant's `/logout` and lands on `/` signed out.

## How it works

Why `@faable/auth-js/server`: it is the framework-neutral name of the server client (the same module as `@faable/auth-js/nextjs`), which only takes a Web `Request` and returns a Web `Response` (`handleLogin`, `handleCallback`, `handleLogout`, `getSession`, `getAccessToken`). Those are exactly what loaders and actions receive and return, and nothing in that path imports Next.js, so the session code is the same as in the [Next.js server-side example](../nextjs-server-side).

- [`app/auth.server.ts`](app/auth.server.ts): `createFaableAuth()` with this app's routes and the audience. The `.server` suffix keeps it out of the browser bundle.
- [`app/routes/login.ts`](app/routes/login.ts), [`callback.ts`](app/routes/callback.ts), [`logout.ts`](app/routes/logout.ts): resource routes, one line each.
- [`app/routes/dashboard.tsx`](app/routes/dashboard.tsx): `getSession(request)` in the loader, `throw redirect('/login?returnTo=…')` when there is none.
- [`app/routes/home.tsx`](app/routes/home.tsx): the signed-in user from the loader, and the action that calls the API with `getAccessToken(request)` and forwards its refreshed `Set-Cookie`.

## Learn more

- [Next.js on the server](https://faable.com/docs/auth/quickstart/nextjs-server-side): the guide for the server client, whose handlers and session this example uses
- [Authorization Code with PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [RP-initiated and back-channel logout](https://faable.com/docs/auth/oidc/logout)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens) in your API
- [React Router framework mode](https://reactrouter.com/start/framework/installation) and [upgrading from Remix](https://reactrouter.com/upgrading/remix)
