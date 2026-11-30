# Faable Auth + Angular example

A standalone Angular app that signs users in with Faable Auth (OAuth 2.0 Authorization Code + PKCE),
protects a route with a guard, and calls an API through an HTTP interceptor that adds the access token.

Angular 22 · standalone components · signals · TypeScript · [`@faable/auth-js`](https://www.npmjs.com/package/@faable/auth-js) 3

## What it shows

- Sign in through your tenant's hosted login with `auth.signIn()` (Authorization Code + PKCE, no client secret).
- A root `AuthService` that exposes the session as a **signal**, kept in sync by `onAuthStateChange` + `getSession()`.
- A functional route guard (`canActivate`) that sends signed-out users to the login and brings them back to the page they asked for.
- A functional `HttpClient` interceptor that attaches `Authorization: Bearer <access_token>` **only** to requests for `API_URL`.
- A `/callback` route that finishes the login with `handleRedirectCallback()`.

## Requirements

- Node.js 22.22.3+ or 24.15+ (required by Angular CLI 22).
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), create a **Client** for
  this SPA and set:

  | Setting               | Value                            |
  | --------------------- | -------------------------------- |
  | Allowed Callback URLs | `http://localhost:4200/callback` |
  | Allowed Logout URLs   | `http://localhost:4200`          |
  | Allowed Web Origins   | `http://localhost:4200`          |

- Optional, to call an API: an **API** in the dashboard (its identifier, e.g.
  `https://api.example.com`, is the audience) and one of the API examples in this repo running on
  `http://localhost:8000` (for example [`express`](../express) or [`fastapi`](../fastapi)).

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/angular
npm install
# edit src/environments/environment.ts: your domain and client id
npm start
```

Open http://localhost:4200. For a production build: `npm run build` (output in `dist/angular/browser`;
serve it with a fallback to `index.html` so `/callback` and `/profile` load the app).

## Configuration

Angular has no `.env`: the settings live in [`src/environments/environment.ts`](src/environments/environment.ts),
under the same names the other examples use. None of them is a secret.

| Setting                 | Required | Description                                                                                                 |
| ----------------------- | -------- | ----------------------------------------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`    | yes      | Your tenant domain, with or without protocol, e.g. `acme.auth.faable.link`.                                 |
| `FAABLE_AUTH_CLIENT_ID` | yes      | The client id of your SPA client.                                                                           |
| `FAABLE_AUTH_AUDIENCE`  | no       | Your API identifier. Without it the access token's `aud` is the userinfo endpoint and APIs will reject it. |
| `API_URL`               | no       | Base URL of the API to call, and the only origin that receives the token. Default `http://localhost:8000`. |

## Try it

1. Click **Sign in**. The browser goes to `https://<your-domain>/authorize?...` with `client_id`,
   `redirect_uri=http://localhost:4200/callback`, `code_challenge` and `code_challenge_method=S256`
   (plus `audience` when set).
2. Log in. You come back to `/callback`, the code is exchanged for tokens, and the home page shows
   your name and email.
3. Open **Profile (protected)** and click **Call API**. The app calls `${API_URL}/api/private` and
   prints the status and JSON response (`sub`, `scope`, ...) or the error.
4. Sign out, then open http://localhost:4200/profile directly: the guard sends you to the login and,
   after signing in, back to `/profile`.
5. Click **Sign out**. The session ends on the tenant too, and you land back on `http://localhost:4200`.

## How it works

- [`src/app/auth.service.ts`](src/app/auth.service.ts) creates the client with `createClient()` and exposes `session` and `user` signals.
- [`src/app/auth.guard.ts`](src/app/auth.guard.ts) waits for the session and redirects to the login with `returnTo` when there is none.
- [`src/app/auth.interceptor.ts`](src/app/auth.interceptor.ts) adds the bearer token to requests whose origin is `API_URL`, and to nothing else.
- [`src/app/callback/callback.ts`](src/app/callback/callback.ts) awaits `handleRedirectCallback()` and navigates to `returnTo`.

## Learn more

- [Angular quickstart](https://faable.com/docs/auth/quickstart/angular)
- [Authorization Code flow with PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [Connections](https://faable.com/docs/auth/connections)
