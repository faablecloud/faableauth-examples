# Faable Auth + Node.js machine-to-machine (Client Credentials) example

A Node.js script that gets an M2M access token from Faable Auth with the OAuth 2.0 Client Credentials flow, caches it until shortly before it expires, and calls a protected API with it.
Node.js 22+ · TypeScript · no dependencies (built-in `fetch`)

## What it shows

- `POST <tenant>/oauth/token` with `grant_type=client_credentials`, the client id and secret, the API's `audience` and the `scope` to request.
- A token cache that reuses the token and requests a new one 60 seconds before `expires_in` runs out (the token endpoint is rate-limited per client).
- Calling `GET ${API_URL}/api/orders` with `Authorization: Bearer <token>`, against the [Express](../express) or [Hono](../hono) example (or any API example in this repo).
- Clear errors: a failed token request prints the OAuth `error`, a refused API call prints its `WWW-Authenticate` header.

## Requirements

- Node.js 22 or later.
- A Faable Auth tenant with, in the [dashboard](https://dashboard.faable.com):
  1. **An API** (**Auth → APIs**): identifier `https://api.example.com` (or your own; it is `FAABLE_AUTH_AUDIENCE`), with the permission `read:orders`.
  2. **A machine-to-machine client** (**Auth → Clients**): create a client and, in its **OAuth** tab, set **Application type** to **Machine-to-machine** (grant: Client Credentials). Copy its **Client ID** and **Client Secret**.
- An API example running that accepts that audience, for instance [`../express`](../express) on `http://localhost:8000`.

Keep the client secret on the server: this flow is for services, cron jobs and CLIs, never for browsers or mobile apps.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/m2m-client-credentials
npm install
cp .env.example .env   # fill in your tenant, client and API values
npm start
```

## Configuration

| Variable                    | Required | Description                                                                     |
| --------------------------- | -------- | ------------------------------------------------------------------------------- |
| `FAABLE_AUTH_DOMAIN`        | Yes      | Your tenant's domain, with or without `https://`, such as `acme.auth.faable.link` |
| `FAABLE_AUTH_CLIENT_ID`     | Yes      | The machine-to-machine client's **Client ID**                                   |
| `FAABLE_AUTH_CLIENT_SECRET` | Yes      | Its **Client Secret**. Never commit it                                          |
| `FAABLE_AUTH_AUDIENCE`      | Yes      | The identifier of the API to call. Without it the token is only good for `/userinfo` |
| `FAABLE_AUTH_SCOPE`         | No       | Space-separated permissions to request. Default `read:orders`                   |
| `API_URL`                   | No       | Base URL of the API to call. Default `http://localhost:8000`                    |

Variables already set in the environment take precedence over `.env`.

## Try it

With the [Express example](../express) running on port 8000 for the same audience, `npm start` prints:

```text
Got a new access token (expires in 86400s, scope "read:orders")
{
  "orders": [
    { "id": "ord_1001", "item": "Notebook", "quantity": 2 },
    { "id": "ord_1002", "item": "Pen", "quantity": 10 }
  ],
  "sub": "<your client id>"
}
Reusing the cached access token
Second call succeeded with the same token
```

(`expires_in` is your API's token lifetime.) `sub` is the client id: that is how an API tells a machine from a user (`user_…`). Ask for a permission the API does not require and the call is refused:

```text
$ FAABLE_AUTH_SCOPE=read:users npm start
GET /api/orders answered 403: Bearer error="insufficient_scope", scope="read:orders"
```

**Without a tenant:** the repo's mock issuer also serves `/oauth/token`. From the repo root:

```bash
node scripts/mock-issuer.mjs &      # http://127.0.0.1:4010
(cd express && npm install && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com npm run dev) &
cd m2m-client-credentials
FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_CLIENT_ID=demo FAABLE_AUTH_CLIENT_SECRET=demo \
  FAABLE_AUTH_AUDIENCE=https://api.example.com npm start
```

## How it works

- [`src/token.ts`](src/token.ts): `getAccessToken()` requests the token (form-encoded; JSON works too) and caches it until 60 s before it expires.
- [`src/index.ts`](src/index.ts): calls `/api/orders` twice with the token, to show the cache at work.
- [`src/config.ts`](src/config.ts): reads `.env` and turns the domain into the issuer URL.

## Learn more

- [Client Credentials flow](https://faable.com/docs/auth/oauth-flows/client-credentials): parameters, response, `private_key_jwt`
- [Clients](https://faable.com/docs/auth/clients) and [APIs](https://faable.com/docs/auth/apis)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens): what the API does with the token
