# Faable Auth + Next.js App Router example

A Next.js App Router app that signs users in with Faable Auth from the browser (Authorization Code + PKCE, no client secret) and calls an API with the access token.
Next.js 16 · React 19 · `@faable/auth-js` 3 · `@faable/auth-helpers-react` 1

## What it shows

- A shared client in [`lib/faable.ts`](lib/faable.ts) created with `createClient({ domain, clientId, audience })`.
- `SessionContextProvider` inside a `"use client"` component, so the root layout stays a Server Component.
- Sign in with the tenant's hosted login (`signIn()`), and a `/callback` page that awaits `handleRedirectCallback()` and shows the error if the exchange fails.
- The signed-in user's name and email from `useUser()`, and Sign out with `signOut()`.
- A "Call API" button that sends `Authorization: Bearer <access_token>` to `/api/private` of any API example in this repo.

The tokens live in the browser. To read the session on the server (Server Components, Route Handlers, `proxy.ts`) see [`../nextjs-server-side`](../nextjs-server-side).

## Requirements

- Node.js 20.9 or later.
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), create a **Single Page App** client (public, PKCE, no secret) and set:
  - **Allowed Callback URLs**: `http://localhost:3000/callback`
  - **Allowed Logout URLs**: `http://localhost:3000`
  - **Allowed Web Origins**: `http://localhost:3000`
- Optional, for "Call API": an API under **Auth → APIs** with the identifier you put in `NEXT_PUBLIC_FAABLE_AUTH_AUDIENCE` (e.g. `https://api.example.com`), and one of the API examples of this repo running on `http://localhost:8000`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/nextjs
npm install
cp .env.example .env.local   # set your domain and client id
npm run dev                  # http://localhost:3000
```

For production: `npm run build && npm start`. The `NEXT_PUBLIC_*` values are inlined at build time, so set them before `npm run build`.

## Configuration

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_FAABLE_AUTH_DOMAIN` | Yes | Tenant domain, with or without `https://`, such as `acme.auth.faable.link` |
| `NEXT_PUBLIC_FAABLE_AUTH_CLIENT_ID` | Yes | The client id |
| `NEXT_PUBLIC_FAABLE_AUTH_AUDIENCE` | No | Your API identifier. Without it the access token is not accepted by the API examples |
| `NEXT_PUBLIC_API_URL` | No | Base URL of an API example. Default `http://localhost:8000` |

## Try it

1. Open http://localhost:3000 and click **Sign in**. You land on your tenant's login page (`https://<domain>/authorize?...&code_challenge_method=S256`).
2. After logging in you come back to `/callback`, then to `/`, which shows "Signed in as <name> (<email>)".
3. Click **Call API**. With an API example running you see `200 OK` and its JSON, e.g. `{ "sub": "user_…", "scope": "openid profile email …" }`. Without `NEXT_PUBLIC_FAABLE_AUTH_AUDIENCE` the API answers `401`.
4. Click **Sign out**: the app's refresh token is revoked and the page shows **Sign in** again.

## How it works

- [`lib/faable.ts`](lib/faable.ts): the one `createClient()` instance the app imports.
- [`app/providers/ClientSide.tsx`](app/providers/ClientSide.tsx) and [`app/layout.tsx`](app/layout.tsx): the session provider behind a client boundary.
- [`app/callback/page.tsx`](app/callback/page.tsx): finishes the login with `handleRedirectCallback()` and redirects to `returnTo`.
- [`app/page.tsx`](app/page.tsx): Sign in, user, Call API and Sign out.

## Learn more

- [Next.js quickstart](https://faable.com/docs/auth/quickstart/nextjs), the guide this example follows
- [Next.js on the server](https://faable.com/docs/auth/quickstart/nextjs-server-side)
- [Authorization Code Flow with PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens) in your API
