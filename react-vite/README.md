# Faable Auth + React (Vite) example

A React single-page app that signs users in with Faable Auth (OAuth 2.0 Authorization Code + PKCE),
reads the session with React hooks, and calls an API with the access token.

React 19 · Vite 8 · TypeScript · [`@faable/auth-js`](https://www.npmjs.com/package/@faable/auth-js) 3 ·
[`@faable/auth-helpers-react`](https://www.npmjs.com/package/@faable/auth-helpers-react) 1

## What it shows

- Sign in through your tenant's hosted login with `auth.signIn()` (Authorization Code + PKCE, no client secret).
- Finishing the login on `/callback` with `auth.handleRedirectCallback()` in a `<Callback />` component.
- Reading the session with `SessionContextProvider`, `useSessionContext()` and `useUser()`: login, refresh, logout and other tabs all re-render the app.
- Calling an API with `Authorization: Bearer <access_token>`, read fresh from the session before each call.
- Signing out of the tenant with `auth.signOut({ scope: 'global', returnTo })`.

## Requirements

- Node.js 20.19+ or 22.12+ (required by Vite 8).
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), create a **Client** for
  this SPA and set:

  | Setting               | Value                            |
  | --------------------- | -------------------------------- |
  | Allowed Callback URLs | `http://localhost:5173/callback` |
  | Allowed Logout URLs   | `http://localhost:5173`          |
  | Allowed Web Origins   | `http://localhost:5173`          |

- Optional, to call an API: an **API** in the dashboard (its identifier, e.g.
  `https://api.example.com`, is the audience) and one of the API examples in this repo running on
  `http://localhost:8000` (for example [`express`](../express) or [`fastapi`](../fastapi)).

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/react-vite
npm install
cp .env.example .env   # then fill in your domain and client id
npm run dev
```

Open http://localhost:5173. For a production build: `npm run build && npm run preview` (same port).

## Configuration

Set these in `.env` (Vite only exposes variables prefixed with `VITE_` to the browser):

| Variable                     | Required | Description                                                                                                  |
| ---------------------------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| `VITE_FAABLE_AUTH_DOMAIN`    | yes      | Your tenant domain, with or without protocol, e.g. `acme.auth.faable.link`.                                  |
| `VITE_FAABLE_AUTH_CLIENT_ID` | yes      | The client id of your SPA client.                                                                            |
| `VITE_FAABLE_AUTH_AUDIENCE`  | no       | Your API identifier. Without it the access token's `aud` is the userinfo endpoint and APIs will reject it.  |
| `VITE_API_URL`               | no       | Base URL of the API to call. Default `http://localhost:8000`.                                                |

## Try it

1. Click **Sign in**. The browser goes to `https://<your-domain>/authorize?...` with `client_id`,
   `redirect_uri=http://localhost:5173/callback`, `code_challenge` and `code_challenge_method=S256`
   (plus `audience` when set).
2. Log in. You come back to `/callback`, the code is exchanged for tokens, and the page shows your
   name and email.
3. Click **Call API**. The app calls `${VITE_API_URL}/api/private` and prints the JSON response
   (`sub`, `scope`, ...) or the error status.
4. Click **Sign out**. The session ends on the tenant too, and you land back on `http://localhost:5173`.

## How it works

- [`src/auth.ts`](src/auth.ts) creates the client with `createClient()`. It restores a stored session,
  or exchanges the `?code=` on the callback URL. [`src/main.tsx`](src/main.tsx) wraps the app in
  `SessionContextProvider` with it.
- [`src/App.tsx`](src/App.tsx) renders from `useSessionContext()` / `useUser()` and wires the buttons;
  [`src/Callback.tsx`](src/Callback.tsx) finishes the login on `/callback`.
- [`src/api.ts`](src/api.ts) reads the access token from `getSession()` and calls the API.
- [`vite.config.ts`](vite.config.ts) keeps `appType: 'spa'`, so `/callback` serves `index.html` in
  `vite dev` and `vite preview`. In production, configure the same fallback on your host.

## Learn more

- [React quickstart](https://faable.com/docs/auth/quickstart/react)
- [Authorization Code flow with PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [Connections](https://faable.com/docs/auth/connections)
