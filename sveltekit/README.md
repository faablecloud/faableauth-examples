# Faable Auth + SvelteKit example

A SvelteKit single-page app with Svelte 5 runes that signs users in with Faable Auth (OAuth 2.0
Authorization Code + PKCE) and calls an API with the access token.

SvelteKit 3 · Svelte 5 · Vite 8 · TypeScript · [`@faable/auth-js`](https://www.npmjs.com/package/@faable/auth-js) 3

## What it shows

- Sign in through your tenant's hosted login with `auth.signIn()` (Authorization Code + PKCE, no client secret).
- The session as reactive `$state` (runes), kept in sync by `onAuthStateChange` + `getSession()`: login, refresh, logout and other tabs all re-render.
- A `/callback` route that finishes the login with `auth.handleRedirectCallback()`.
- Calling an API with `Authorization: Bearer <access_token>`, read fresh from the session before each call.
- Configuration through SvelteKit 3's `src/env.ts` (`defineEnvVars` + `$app/env/public`), built as a static SPA with `adapter-static`.

## Requirements

- Node.js 22.17+ (required by SvelteKit 3).
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), create a **Client** for
  this SPA and set:

  | Setting               | Value                            |
  | --------------------- | -------------------------------- |
  | Allowed Callback URLs | `http://localhost:5173/callback` |
  | Allowed Logout URLs   | `http://localhost:5173`          |
  | Allowed Web Origins   | `http://localhost:5173`          |

  Add the same three values with port `4173` if you also want to sign in on `npm run preview`.

- Optional, to call an API: an **API** in the dashboard (its identifier, e.g.
  `https://api.example.com`, is the audience) and one of the API examples in this repo running on
  `http://localhost:8000` (for example [`express`](../express) or [`fastapi`](../fastapi)).

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/sveltekit
npm install
cp .env.example .env   # then fill in your domain and client id
npm run dev
```

Open http://localhost:5173. For a production build: `npm run build && npm run preview`
(http://localhost:4173); the static site is written to `build/`.

## Configuration

Set these in `.env` or in the environment. They are declared in [`src/env.ts`](src/env.ts) as public,
build-time variables, so their values end up in the browser bundle (none of them is a secret).

| Variable                | Required | Description                                                                                                 |
| ----------------------- | -------- | ----------------------------------------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`    | yes      | Your tenant domain, with or without protocol, e.g. `acme.auth.faable.link`.                                 |
| `FAABLE_AUTH_CLIENT_ID` | yes      | The client id of your SPA client.                                                                           |
| `FAABLE_AUTH_AUDIENCE`  | no       | Your API identifier. Without it the access token's `aud` is the userinfo endpoint and APIs will reject it. |
| `API_URL`               | no       | Base URL of the API to call. Default `http://localhost:8000`.                                               |

## Try it

1. Click **Sign in**. The browser goes to `https://<your-domain>/authorize?...` with `client_id`,
   `redirect_uri=http://localhost:5173/callback`, `code_challenge` and `code_challenge_method=S256`
   (plus `audience` when set).
2. Log in. You come back to `/callback`, the code is exchanged for tokens, and the home page shows
   your name and email.
3. Click **Call API**. The app calls `${API_URL}/api/private` and prints the status and JSON response
   (`sub`, `scope`, ...) or the error.
4. Click **Sign out**. The session ends on the tenant too, and you land back on `http://localhost:5173`.

## How it works

- [`src/lib/auth.svelte.ts`](src/lib/auth.svelte.ts) creates the client with `createClient()` and exposes the session as `$state`.
- [`src/routes/+layout.ts`](src/routes/+layout.ts) sets `ssr = false`: the client needs `window` and `localStorage`, so the app runs in the browser only.
- [`src/routes/callback/+page.svelte`](src/routes/callback/+page.svelte) awaits `handleRedirectCallback()` and navigates home.
- [`src/lib/api.ts`](src/lib/api.ts) reads the access token from `getSession()` and calls the API.

## Learn more

- [SvelteKit quickstart](https://faable.com/docs/auth/quickstart/sveltekit)
- [Authorization Code flow with PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [Connections](https://faable.com/docs/auth/connections)
