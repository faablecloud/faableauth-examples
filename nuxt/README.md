# Faable Auth + Nuxt example

A Nuxt 4 app (server-side rendering on) that signs users in with Faable Auth (OAuth 2.0 Authorization Code + PKCE) in a client-only plugin and calls a protected API with the access token.

Nuxt 4.7 · Vue 3.5 · TypeScript · `@faable/auth-js` 3

## What it shows

- Keeping the browser-only SDK out of SSR with a `.client` plugin, and the auth UI inside `<ClientOnly>`.
- A `useState`-backed `useAuth()` composable kept in sync with `onAuthStateChange`.
- A `/callback` page that finishes the Authorization Code + PKCE login with `handleRedirectCallback()`.
- Calling an API with `Authorization: Bearer <access token>`, refreshed automatically by `getSession()`.
- Configuration through Nuxt runtime config (`NUXT_PUBLIC_*`), so one build works for any tenant.

## Requirements

- Node.js 22.22+ or 24.15+ (what Nuxt 4.7 declares)
- A [Faable Auth](https://faable.com/docs/auth/get-started) tenant. In the [dashboard](https://dashboard.faable.com), create a client for a single-page app and set:

| Setting | Value |
|---|---|
| Allowed Callback URLs | `http://localhost:3000/callback` |
| Allowed Logout URLs | `http://localhost:3000` |
| Allowed Web Origins | `http://localhost:3000` |

- Optional, for the "Call API" button: one of the API examples in this repo (for instance [`express`](../express)) running on `http://localhost:8000`, configured with the same API identifier you put in `NUXT_PUBLIC_FAABLE_AUTH_AUDIENCE`.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/nuxt
npm install
cp .env.example .env   # then fill in your domain and client id
npm run dev
```

Open <http://localhost:3000>.

For production: `npm run build`, then run `node .output/server/index.mjs` with the same `NUXT_PUBLIC_*` variables set in the environment (`.env` is only read by `nuxt dev` and `nuxt preview`).

## Configuration

| Variable | Required | Description |
|---|---|---|
| `NUXT_PUBLIC_FAABLE_AUTH_DOMAIN` | Yes | Your tenant domain, with or without protocol, such as `acme.auth.faable.link` |
| `NUXT_PUBLIC_FAABLE_AUTH_CLIENT_ID` | Yes | The client id of your client |
| `NUXT_PUBLIC_FAABLE_AUTH_AUDIENCE` | No | Your API identifier, such as `https://api.example.com`. Without it the access token is not valid for the API examples |
| `NUXT_PUBLIC_API_URL` | No | Base URL of the API to call. Default `http://localhost:8000` |

They map to `runtimeConfig.public` in [`nuxt.config.ts`](nuxt.config.ts).

## Try it

1. Click **Sign in**. You are redirected to `https://<your-domain>/authorize?...&code_challenge_method=S256`, sign in, and come back to `/callback`.
2. The page shows your name and email.
3. Click **Call API**. The app sends `GET ${NUXT_PUBLIC_API_URL}/api/private` with your access token and prints the JSON response, for example `{ "sub": "user_...", "scope": "openid profile email", ... }`. A `401` usually means the token's audience does not match the API's.
4. Click **Sign out**. You are signed out of this app and of the tenant, and sent back to `http://localhost:3000`.

## How it works

- [`app/plugins/faable.client.ts`](app/plugins/faable.client.ts): creates the client in the browser only, subscribes to auth changes once and provides it as `$auth`.
- [`app/composables/useAuth.ts`](app/composables/useAuth.ts): exposes the shared session, user, `signIn` and `signOut`.
- [`app/pages/callback.vue`](app/pages/callback.vue): the `/callback` page; calls `handleRedirectCallback()` in `onMounted`.
- [`app/composables/useApi.ts`](app/composables/useApi.ts): reads a fresh access token with `getSession()` and calls the API.

## Learn more

- [Nuxt quickstart](https://faable.com/docs/auth/quickstart/nuxt): the step-by-step guide this example follows (written for Nuxt 3; in Nuxt 4 the same files live under `app/`)
- [Authorization Code flow with PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [Hosted login](https://faable.com/docs/auth/hosted-login)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens): the API side
