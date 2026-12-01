# Faable Auth + React Native (Expo) example

An iOS, Android and web app that signs users in with Faable Auth (OAuth 2.0 Authorization Code +
PKCE in the system browser), keeps the session on the device, and calls an API with the access token.

Expo SDK 58 · React Native 0.88 · React 19 · Expo Router · [`@faable/auth-js`](https://www.npmjs.com/package/@faable/auth-js) 3 ·
[`@faable/auth-helpers-react`](https://www.npmjs.com/package/@faable/auth-helpers-react) 1

## What it shows

- Sign in through your tenant's hosted login in the system browser, with a PKCE (S256) challenge and
  no client secret, all run by the SDK: `auth.signIn({ skipBrowserRedirect: true })` builds the URL
  (the challenge is made with `expo-crypto`), `expo-web-browser` opens it, and
  `auth.exchangeCodeForSession()` turns the redirect into a session kept in `AsyncStorage` and refreshed
  while the app is in the foreground.
- An optional "Continue with Google" button that skips the hosted login and goes straight to one
  connection (`connection_id`).
- Reading the session with `SessionContextProvider` / `useSessionContext()`, calling an API with
  `Authorization: Bearer <access_token>`, and signing out.

## Requirements

- Node.js 22.13+ or 24.3+ (required by Expo SDK 58).
- To run on a device: [Expo Go](https://expo.dev/go), or a development build with the
  [Android and iOS tooling](https://docs.expo.dev/get-started/set-up-your-environment/).
- A Faable Auth tenant. In the [dashboard](https://dashboard.faable.com), create a **Client** for
  this app and set:

  | Setting               | Value                                                                                 |
  | --------------------- | ------------------------------------------------------------------------------------- |
  | Allowed Callback URLs | `faableauthexample://callback` (development and store builds)                         |
  |                       | `exp://<your-computer-ip>:8081/--/callback` (Expo Go, see below)                      |
  |                       | `http://localhost:8081/callback` (web)                                                |
  | Allowed Logout URLs   | none needed: sign out revokes the refresh token and clears the device, with no redirect |
  | Allowed Web Origins   | `http://localhost:8081` (web only)                                                    |

  Callback URLs are matched exactly. In Expo Go the URL contains the IP of the computer running
  Expo, so in development the sign-in screen prints the exact **Redirect URI** to register (for
  example `exp://192.168.1.20:8081/--/callback`). The `faableauthexample` scheme is set in
  [`app.json`](app.json); change it there and in [`src/lib/config.ts`](src/lib/config.ts) for your own app.

- Optional, to call an API: an **API** in the dashboard (its identifier, e.g.
  `https://api.example.com`, is the audience) and one of the API examples in this repo running on
  port 8000 (for example [`express`](../express) or [`fastapi`](../fastapi)).

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/react-native-expo
npm install
cp .env.example .env   # then fill in your domain and client id
npx expo start         # press i (iOS), a (Android) or w (web), or scan the QR code with Expo Go
```

For a development build with the `faableauthexample://` scheme, use `npm run ios` or
`npm run android` instead (they run `expo run:ios` / `expo run:android`).

## Configuration

Expo reads `.env` when it starts; restart it after a change.

| Variable                                | Required | Description                                                                                             |
| --------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| `EXPO_PUBLIC_FAABLE_AUTH_DOMAIN`        | yes      | Your tenant domain, with or without `https://` (`acme.auth.faable.link`)                                |
| `EXPO_PUBLIC_FAABLE_AUTH_CLIENT_ID`     | yes      | The client id                                                                                           |
| `EXPO_PUBLIC_FAABLE_AUTH_CONNECTION_ID` | no       | A connection id; shows a "Continue with Google" button that signs in with it directly                    |
| `EXPO_PUBLIC_FAABLE_AUTH_AUDIENCE`      | no       | The API identifier, so the access token is accepted by the API examples                                 |
| `EXPO_PUBLIC_API_URL`                   | no       | Base URL of an API example. Default `http://localhost:8000`                                             |

`localhost` on a phone or the Android emulator is the device itself: point `EXPO_PUBLIC_API_URL` at
your computer's IP (`http://192.168.1.20:8000`), or at `http://10.0.2.2:8000` from the Android emulator.

## Try it

1. Tap **Sign in**. The system browser opens your tenant's login page.
2. Sign in. The browser closes and the app shows your name, email and picture.
3. Tap **Call API**. With an API example running and `EXPO_PUBLIC_FAABLE_AUTH_AUDIENCE` set, you see
   `200 OK` and the JSON from `GET /api/private` (`sub`, `scope`, ...). Without an audience the API
   answers `401`: the token is for `/userinfo`, not for your API.
4. Close and reopen the app: you are still signed in. Tap **Sign out** to end the session.

## How it works

- [`src/lib/sign-in.ts`](src/lib/sign-in.ts): iOS and Android. `auth.signIn({ skipBrowserRedirect: true })`
  for the `/authorize` URL, `WebBrowser.openAuthSessionAsync()` to open it, and
  `auth.exchangeCodeForSession(result.url)` for the session.
- [`src/lib/sign-in.web.ts`](src/lib/sign-in.web.ts): web. `auth.signIn({ redirectTo })`; the SDK runs PKCE
  and exchanges the code on [`src/app/callback.tsx`](src/app/callback.tsx).
- [`src/lib/auth.ts`](src/lib/auth.ts): the `createClient()` instance (with `AsyncStorage` and
  `expo-crypto` on devices), the refresh started and stopped with the app state, and the API call.
- [`src/app/index.tsx`](src/app/index.tsx): the screen. Signed out: the sign-in buttons. Signed in:
  the profile, Call API and Sign out.

## Learn more

- [React Native quickstart](https://faable.com/docs/auth/quickstart/react-native)
- [Authorization Code with PKCE](https://faable.com/docs/auth/oauth-flows/authorization-code)
- [Refresh tokens](https://faable.com/docs/auth/oauth-flows/refresh-token)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens) (what the API examples do)
- [`@faable/auth-js` reference](https://github.com/faablecloud/auth-js#readme)
