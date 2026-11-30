# Faable Auth + Next.js App Router server-side example

A Next.js App Router app that runs the Faable Auth login on the server: the session lives in an encrypted `HttpOnly` cookie, Server Components read it, `proxy.ts` protects routes, and a Route Handler calls an API with the user's access token.
Next.js 16 · React 19 · `@faable/auth-js/nextjs` 3

## What it shows

- One catch-all Route Handler that mounts `/auth/login`, `/auth/callback`, `/auth/logout` and `/auth/backchannel-logout` (Authorization Code + PKCE with `state` and `nonce`, `id_token` verified against the tenant JWKS).
- `getSession()` in Server Components: the page is rendered for the right user before it reaches the browser, and the browser never sees a token.
- `proxy.ts` (the Next.js 16 name for `middleware.ts`) sending anonymous visitors of `/dashboard` to the login with `returnTo` set.
- A Route Handler that calls `/api/private` of any API example in this repo with `getAccessToken()`, which refreshes the token on the server when it is about to expire.
- Sign out through the tenant's `/logout`, so the SSO session ends too.

For the browser-only version (tokens in the browser, React hooks) see [`../nextjs`](../nextjs).

## Requirements

- Node.js 20.9 or later.
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), create a **Regular Web App** client (then set `FAABLE_AUTH_CLIENT_SECRET`) or a **Single Page App** client (PKCE only, leave the secret empty), and set:
  - **Allowed Callback URLs**: `http://localhost:3000/auth/callback`
  - **Allowed Logout URLs**: `http://localhost:3000/`
  - **Back-channel logout URI** (optional, needs a URL the tenant can reach, not `localhost`): `https://<your-app>/auth/backchannel-logout`
- Optional, for "Call API": an API under **Auth → APIs** with the identifier you put in `FAABLE_AUTH_AUDIENCE` (e.g. `https://api.example.com`), and one of the API examples of this repo running on `http://localhost:8000`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/nextjs-server-side
npm install
cp .env.example .env.local   # set domain, client id and a secret: openssl rand -base64 32
npm run dev                  # http://localhost:3000
```

For production: `npm run build && npm start`. `createFaableAuth()` checks its configuration when the module loads, so the variables must also be set for `npm run build`.

## Configuration

| Variable | Required | Description |
|---|---|---|
| `FAABLE_AUTH_DOMAIN` | Yes | Tenant domain, with or without `https://`, such as `acme.auth.faable.link` |
| `FAABLE_AUTH_CLIENT_ID` | Yes | The client id |
| `FAABLE_AUTH_CLIENT_SECRET` | No | Only for a confidential (Regular Web App) client |
| `FAABLE_AUTH_SECRET` | Yes | At least 32 characters; encrypts the session cookie. Changing it signs everyone out |
| `FAABLE_AUTH_BASE_URL` | Yes | The origin the browser uses, e.g. `http://localhost:3000` |
| `FAABLE_AUTH_AUDIENCE` | No | Your API identifier. Without it the access token is not accepted by the API examples |
| `API_URL` | No | Base URL of an API example. Default `http://localhost:8000` |

None of these are `NEXT_PUBLIC_`: they stay on the server.

## Try it

1. Open http://localhost:3000/dashboard while signed out. `proxy.ts` redirects you to `/auth/login?returnTo=/dashboard`, which redirects to your tenant (`https://<domain>/authorize?...&code_challenge_method=S256`).
2. Log in. `/auth/callback` sets the `faable_session` cookie (`HttpOnly`, `SameSite=Lax`) and sends you back to `/dashboard`, which prints the claims of your verified `id_token`.
3. On `/`, click **Call API**. The app's `/call-api` handler calls the API with your access token and returns, e.g., `{ "status": 200, "body": { "sub": "user_…", ... } }`. Without `FAABLE_AUTH_AUDIENCE` the API answers `401`.
4. Click **Sign out**: the cookie is cleared, the browser goes through the tenant's `/logout` and lands on `/` signed out. `/call-api` now answers `401`.

## How it works

- [`lib/faable-auth.ts`](lib/faable-auth.ts): `createFaableAuth()`, configured from `FAABLE_AUTH_*`.
- [`app/auth/[...faable]/route.ts`](app/auth/%5B...faable%5D/route.ts): `export const { GET, POST } = faableAuth.handlers`.
- [`proxy.ts`](proxy.ts): keeps the session fresh and protects `/dashboard`.
- [`app/page.tsx`](app/page.tsx), [`app/dashboard/page.tsx`](app/dashboard/page.tsx) and [`app/call-api/route.ts`](app/call-api/route.ts): `getSession()` and `getAccessToken()` on the server. The session is read inside `<Suspense>` because the app uses Cache Components, the `create-next-app` default.

## Learn more

- [Next.js on the server](https://faable.com/docs/auth/quickstart/nextjs-server-side), the guide this example follows
- [Next.js quickstart](https://faable.com/docs/auth/quickstart/nextjs) (client side)
- [RP-initiated and back-channel logout](https://faable.com/docs/auth/oidc/logout)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens) in your API
