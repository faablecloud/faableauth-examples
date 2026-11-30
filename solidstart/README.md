# Faable Auth + SolidStart example

A SolidStart app with server-side rendering that runs the Faable Auth login on the server: Authorization Code + PKCE, the session in an encrypted `HttpOnly` cookie, a protected route guarded by a `"use server"` query, and a server action that calls an API with the user's access token.
SolidStart 2 · Solid 1.9 · Nitro 3 · `@faable/auth-js` 3 (server client)

## What it shows

- One catch-all API route, [`src/routes/auth/[...faable].ts`](src/routes/auth/%5B...faable%5D.ts), that mounts `/auth/login`, `/auth/callback`, `/auth/logout` and `/auth/backchannel-logout` (PKCE with `state` and `nonce`, `id_token` verified against the tenant JWKS).
- A protected `/dashboard`: the `requireUser` query runs on the server (`"use server"`) and redirects anonymous visitors to the login, both on the first page load (a real `302`) and on client-side navigation.
- The session read from the cookie on the server, with the access token refreshed when it is about to expire; the browser never sees a token.
- "Call API" as a server [action](https://docs.solidjs.com/solid-router/reference/data-apis/action) submitted by a plain form: the server calls `/api/private` of any API example in this repo with the access token.
- Sign out through the tenant's `/logout`, so the SSO session ends too.

## Requirements

- Node.js 24 or later (what SolidStart 2 requires).
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), create a **Regular Web App** client (then set `FAABLE_AUTH_CLIENT_SECRET`) or a **Single Page App** client (PKCE only, leave the secret empty), and set:
  - **Allowed Callback URLs**: `http://localhost:3000/auth/callback`
  - **Allowed Logout URLs**: `http://localhost:3000/`
  - **Back-channel logout URI** (optional, needs a URL the tenant can reach, not `localhost`): `https://<your-app>/auth/backchannel-logout`
- Optional, for "Call API": an API under **Auth → APIs** with the identifier you put in `FAABLE_AUTH_AUDIENCE` (e.g. `https://api.example.com`), and one of the API examples of this repo running on `http://localhost:8000`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/solidstart
npm install
cp .env.example .env   # set domain, client id and a secret: openssl rand -base64 32
npm run dev            # http://localhost:3000
```

For production:

```bash
npm run build   # Node server in .output/
npm start       # reads .env if present, or set the variables in the environment
```

The variables are read when the server runs, not when it is built.

## Configuration

Read from `process.env` on the server only ([`src/lib/faable-auth.ts`](src/lib/faable-auth.ts)); none of them is bundled for the browser.

| Variable | Required | Description |
|---|---|---|
| `FAABLE_AUTH_DOMAIN` | Yes | Tenant domain, with or without `https://`, such as `acme.auth.faable.link` |
| `FAABLE_AUTH_CLIENT_ID` | Yes | The client id |
| `FAABLE_AUTH_CLIENT_SECRET` | No | Only for a confidential (Regular Web App) client |
| `FAABLE_AUTH_SECRET` | Yes | At least 32 characters; encrypts the session cookie. Changing it signs everyone out |
| `FAABLE_AUTH_BASE_URL` | No | The origin the browser uses. Default `http://localhost:3000` |
| `FAABLE_AUTH_AUDIENCE` | No | Your API identifier. Without it the access token is not accepted by the API examples |
| `API_URL` | No | Base URL of an API example. Default `http://localhost:8000` |
| `PORT` | No | Port of the production server. Default `3000` |

## Try it

1. Open http://localhost:3000/dashboard while signed out. `requireUser` redirects you to `/auth/login?returnTo=%2Fdashboard`, which redirects to your tenant (`https://<domain>/authorize?...&code_challenge_method=S256`).
2. Log in. `/auth/callback` sets the `faable_session` cookie (`HttpOnly`, `SameSite=Lax`) and sends you back to `/dashboard`, which prints the claims of your verified `id_token`.
3. Click **Call API**. The `callApi` action calls the API with your access token on the server and shows, e.g., `{ "status": 200, "body": { "sub": "user_…", ... } }`. Without `FAABLE_AUTH_AUDIENCE` the API answers `401`.
4. Click **Sign out**: the cookie is cleared, the browser goes through the tenant's `/logout` and lands on `/` signed out.

## How it works

- [`src/lib/faable-auth.ts`](src/lib/faable-auth.ts): `createFaableAuth()` configured from the environment, `readSession()` (forwards a refreshed cookie to the response) and the login redirect. Imports `server-only`.
- [`src/routes/auth/[...faable].ts`](src/routes/auth/%5B...faable%5D.ts): `GET` and `POST` forward the `Request` to `faableAuth().handlers`.
- [`src/lib/session.ts`](src/lib/session.ts): the server functions `getUser`, `requireUser` (queries) and `callApi` (action).
- [`src/routes/dashboard.tsx`](src/routes/dashboard.tsx): the protected page; `createAsync(..., { deferStream: true })` waits for `requireUser` so its redirect happens before any HTML is sent. Links to `/auth/*` carry `rel="external"` so the router does a full page load.

**Why `@faable/auth-js/nextjs` in a SolidStart app?** The server client is published under the `/nextjs` entry point, but it is built on web-standard `Request`/`Response`: the route handlers take a `Request` and return a `Response`, and `getSession(request)` / `getAccessToken(request)` read the `Cookie` header of the `Request` they are given. Only two calls reach into Next.js: `faableAuth.middleware()` (imports `next/server` for `NextResponse`) and `getSession()` / `getAccessToken()` called with **no** argument (imports `next/headers`). This app never calls those, so `next` is not installed. Its optional peer dependency on `next` is only for Next.js apps.

## Learn more

- [Next.js on the server](https://faable.com/docs/auth/quickstart/nextjs-server-side): the guide for the same server client (`createFaableAuth`, handlers, sessions, `onLogin`)
- [Authorization Code + PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [RP-initiated and back-channel logout](https://faable.com/docs/auth/oidc/logout)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens) in your API
