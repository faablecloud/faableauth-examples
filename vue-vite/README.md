# Faable Auth + Vue example

A Vue 3 single-page app that signs users in with Faable Auth (OAuth 2.0 Authorization Code + PKCE) and calls a protected API with the access token.

Vue 3.5 · Vite 8 · Vue Router 5 · TypeScript · `@faable/auth-js` 3

## What it shows

- Sign in through your tenant's hosted login with Authorization Code + PKCE (no client secret).
- A reactive `useAuth()` composable built on `createClient`, `onAuthStateChange` and `getSession`.
- A `/callback` route (Vue Router) that finishes the login with `handleRedirectCallback()`.
- Calling an API with `Authorization: Bearer <access token>`, refreshed automatically by `getSession()`.
- Global sign out (this app and the tenant's SSO session).

## Requirements

- Node.js 20.19+ or 22.12+
- A [Faable Auth](https://faable.com/docs/auth/get-started) tenant. In the [dashboard](https://dashboard.faable.com), create a client for a single-page app and set:

| Setting | Value |
|---|---|
| Allowed Callback URLs | `http://localhost:5173/callback` |
| Allowed Logout URLs | `http://localhost:5173` |
| Allowed Web Origins | `http://localhost:5173` |

- Optional, for the "Call API" button: one of the API examples in this repo (for instance [`express`](../express)) running on `http://localhost:8000`, configured with the same API identifier you put in `VITE_FAABLE_AUTH_AUDIENCE`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/vue-vite
npm install
cp .env.example .env   # then fill in your domain and client id
npm run dev
```

Open <http://localhost:5173>. The port is fixed (`strictPort`) so it always matches the URLs registered for the client.

For a production build: `npm run build && npm run preview` (also on port 5173). Vite inlines `VITE_*` variables at build time, so set them before building. When you deploy the `dist/` folder, configure your host to serve `index.html` for every path so `/callback` works.

## Configuration

| Variable | Required | Description |
|---|---|---|
| `VITE_FAABLE_AUTH_DOMAIN` | Yes | Your tenant domain, with or without protocol, such as `acme.auth.faable.link` |
| `VITE_FAABLE_AUTH_CLIENT_ID` | Yes | The client id of your SPA client |
| `VITE_FAABLE_AUTH_AUDIENCE` | No | Your API identifier, such as `https://api.example.com`. Without it the access token is not valid for the API examples |
| `VITE_API_URL` | No | Base URL of the API to call. Default `http://localhost:8000` |

## Try it

1. Click **Sign in**. You are redirected to `https://<your-domain>/authorize?...&code_challenge_method=S256`, sign in, and come back to `/callback`.
2. The page shows your name and email.
3. Click **Call API**. The app sends `GET ${VITE_API_URL}/api/private` with your access token and prints the JSON response, for example `{ "sub": "user_...", "scope": "openid profile email", ... }`. A `401` usually means the token's audience does not match the API's.
4. Click **Sign out**. You are signed out of this app and of the tenant, and sent back to `http://localhost:5173`.

## How it works

- [`src/auth-client.ts`](src/auth-client.ts): creates the single `@faable/auth-js` client from the environment.
- [`src/auth.ts`](src/auth.ts): the `useAuth()` composable, a module-scoped session `ref` kept in sync with `onAuthStateChange`.
- [`src/views/CallbackView.vue`](src/views/CallbackView.vue): the `/callback` route; calls `handleRedirectCallback()` and returns to the app.
- [`src/api.ts`](src/api.ts): reads a fresh access token with `getSession()` and calls the API.

## Learn more

- [Vue quickstart](https://faable.com/docs/auth/quickstart/vue): the step-by-step guide this example follows
- [Authorization Code flow with PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [Hosted login](https://faable.com/docs/auth/hosted-login)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens): the API side
