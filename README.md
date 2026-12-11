<p align="center">
  <a href="https://faable.com/docs/auth">
    <img src=".github/assets/cover.png" alt="Faable Auth examples: sign-in and APIs for the stacks you already use" width="100%">
  </a>
</p>

<p align="center">
  <a href="https://github.com/faablecloud/faableauth-examples/actions/workflows/ci.yml"><img alt="CI" src="https://github.com/faablecloud/faableauth-examples/actions/workflows/ci.yml/badge.svg"></a>
  <a href="LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-7270ee?labelColor=121a29"></a>
  <a href="https://faable.com/docs/auth"><img alt="Documentation" src="https://img.shields.io/badge/docs-faable.com-7270ee?labelColor=121a29"></a>
</p>

# Faable Auth examples

27 runnable examples that add [Faable Auth](https://faable.com/docs/auth) to the stacks people use
today. The frontend and mobile examples sign users in with OAuth 2.0 and OpenID Connect
(Authorization Code + PKCE). The API examples validate JWT access tokens against your tenant's
JWKS, then authorize requests by scope. Every example is small, on the current release of its
framework, and built and tested in CI every week.

**Jump to:** [Frontend](#frontend) · [Mobile](#mobile) · [Backend APIs](#backend-apis) ·
[Machines and AI agents](#machines-and-ai-agents) · [Mix and match](#mix-and-match) ·
[Test an API without a tenant](#test-an-api-without-a-tenant)

## Frontend

Sign in with the hosted login, show the user, call an API with the access token, sign out.

| Example | Framework | What it shows | Quickstart |
| --- | --- | --- | --- |
| [`nextjs`](./nextjs) | Next.js 16 (App Router) | Session in client components | [Next.js](https://faable.com/docs/auth/quickstart/nextjs) |
| [`nextjs-server-side`](./nextjs-server-side) | Next.js 16 (App Router) | Session in Server Components, Route Handlers and middleware | [Next.js server-side](https://faable.com/docs/auth/quickstart/nextjs-server-side) |
| [`react-router`](./react-router) | React Router 8 (ex-Remix) | Server-side session in loaders and actions | — |
| [`remix`](./remix) | Remix 3 | Server-side session | — |
| [`astro`](./astro) | Astro 7 | Server-side session in middleware, on-demand rendering | — |
| [`solidstart`](./solidstart) | SolidStart 2 | Server-side session in `"use server"` functions | — |
| [`react-vite`](./react-vite) | React 19 + Vite 8 | SPA with `@faable/auth-js/react` hooks | [React](https://faable.com/docs/auth/quickstart/react) |
| [`vue-vite`](./vue-vite) | Vue 3.5 + Vite 8 | A `useAuth()` composable and Vue Router | [Vue](https://faable.com/docs/auth/quickstart/vue) |
| [`nuxt`](./nuxt) | Nuxt 4 | A client plugin, `useAuth()` and SSR-safe rendering | [Nuxt](https://faable.com/docs/auth/quickstart/nuxt) |
| [`sveltekit`](./sveltekit) | SvelteKit 3 + Svelte 5 | Session as runes `$state`, static SPA build | [SvelteKit](https://faable.com/docs/auth/quickstart/sveltekit) |
| [`angular`](./angular) | Angular 22 | Signals, a route guard and an HTTP interceptor | [Angular](https://faable.com/docs/auth/quickstart/angular) |
| [`javascript-vite`](./javascript-vite) | TypeScript + Vite 8, no framework | The core pattern every framework builds on | [JavaScript](https://faable.com/docs/auth/quickstart/javascript) |

## Mobile

| Example | Framework | What it shows | Quickstart |
| --- | --- | --- | --- |
| [`react-native-expo`](./react-native-expo) | Expo SDK 58 + React Native 0.88 | PKCE in the system browser, session in `AsyncStorage`, Expo Router | [React Native](https://faable.com/docs/auth/quickstart/react-native) |

## Backend APIs

Every API example verifies the access token's signature, issuer, audience and expiry, and pins
the algorithm to RS256. They all expose the same three routes:

| Route | Access |
| --- | --- |
| `GET /api/public` | Anyone |
| `GET /api/private` | Any valid access token. Returns the caller's `sub` and scopes |
| `GET /api/orders` | A token that grants `read:orders` in `scope` or `permissions`. Otherwise `403` |

| Example | Language | Framework | Token validation |
| --- | --- | --- | --- |
| [`express`](./express) | TypeScript | Express 5 | `jose` |
| [`fastify`](./fastify) | TypeScript | Fastify 5 | `@faable/auth-sdk/fastify` |
| [`nestjs`](./nestjs) | TypeScript | NestJS 12 | `jose` in a global guard |
| [`hono`](./hono) | TypeScript | Hono 4 (Node, Bun, Deno, Workers) | `jose` |
| [`fastapi`](./fastapi) | Python | FastAPI | PyJWT |
| [`django`](./django) | Python | Django 6 + Django REST Framework | PyJWT |
| [`flask`](./flask) | Python | Flask 3 | PyJWT |
| [`go`](./go) | Go | `net/http` | `golang-jwt` + `keyfunc` |
| [`spring-boot`](./spring-boot) | Java | Spring Boot 4 + Spring Security | OAuth2 Resource Server |
| [`dotnet`](./dotnet) | C# | ASP.NET Core 11 | `JwtBearer` |
| [`rails`](./rails) | Ruby | Rails 8.1 (API mode) | `jwt` gem |
| [`laravel`](./laravel) | PHP | Laravel 13 | `firebase/php-jwt` |

The four checks are explained in [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens).

## Machines and AI agents

| Example | What it shows | Docs |
| --- | --- | --- |
| [`m2m-client-credentials`](./m2m-client-credentials) | A backend job gets a token with the Client Credentials flow, caches it and calls an API | [Client credentials](https://faable.com/docs/auth/oauth-flows/client-credentials) |
| [`mcp-server`](./mcp-server) | A remote MCP server protected with OAuth, ready for Claude, Claude Code and MCP Inspector | [OAuth for MCP servers](https://faable.com/docs/auth/guides/mcp-authorization) |

## Before you start

You need a Faable account and an Auth tenant. Create both in the
[dashboard](https://dashboard.faable.com), or follow
[Get started](https://faable.com/docs/auth/get-started). Then:

- **For a frontend or mobile example**, create a client and add the example's local URLs to its
  Allowed Callback URLs, Allowed Logout URLs and Allowed Web Origins. Each README lists them.
- **For an API example**, register an [API](https://faable.com/docs/auth/apis). Its identifier is the
  audience the example accepts. Add a `read:orders` permission to try `/api/orders`.

Every example reads the same variables: `FAABLE_AUTH_DOMAIN` (your tenant, such as
`acme.auth.faable.link`), `FAABLE_AUTH_CLIENT_ID` and `FAABLE_AUTH_AUDIENCE`. Frontends use their
framework's public prefix, such as `VITE_`, `NEXT_PUBLIC_` or `NUXT_PUBLIC_`. Each example has a
`.env.example` to copy.

## Mix and match

Any frontend works with any API. Set the frontend's audience to your API's identifier and its
`API_URL` to the API (all of them listen on `http://localhost:8000`). The **Call API** button then
sends the access token to `/api/private`.

```mermaid
sequenceDiagram
    participant U as Browser or app
    participant T as Faable Auth tenant
    participant A as Your API
    U->>T: /authorize (PKCE, audience)
    T-->>U: code
    U->>T: /oauth/token (code + verifier)
    T-->>U: access token (RS256 JWT)
    U->>A: GET /api/private, Authorization: Bearer
    A->>T: JWKS (once, then cached)
    A-->>U: 200 { sub, scope }
```

## Test an API without a tenant

[`scripts/mock-issuer.mjs`](scripts/mock-issuer.mjs) is a local stand-in for a tenant. It publishes
OpenID metadata and a JWKS, and mints good and deliberately broken tokens.
[`scripts/check-api.mjs`](scripts/check-api.mjs) runs 16 checks against any API example: a valid
token, a tampered signature, another key, `alg: none`, an expired token, another issuer, another
audience, a scope that only looks alike, and more.

```bash
node scripts/mock-issuer.mjs &
(cd express && npm install && FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=https://api.example.com npm run dev) &
node scripts/check-api.mjs http://127.0.0.1:8000
```

CI runs this for every API example on every push. The mock is for tests only: it hands out
tokens to anyone who asks.

## Documentation

- [Faable Auth documentation](https://faable.com/docs/auth)
- [Quickstarts](https://faable.com/docs/auth/quickstart)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [OAuth 2.0 flows](https://faable.com/docs/auth/oauth-flows)
- [`@faable/auth-js`](https://github.com/faablecloud/auth-js), the JavaScript SDK the frontend examples use
- [`@faable/auth-sdk`](https://www.npmjs.com/package/@faable/auth-sdk), the SDK for backends

## Support

- **Community help, on every plan:** [GitHub Discussions](https://github.com/orgs/faablecloud/discussions)
- **Help from the Faable team, on the Hobby and Pro plans:** [support@faable.com](mailto:support@faable.com).
  See the [support page](https://faable.com/docs/platform/support)
- **Bugs in an example:** [open an issue](https://github.com/faablecloud/faableauth-examples/issues)
- **Security issues:** report them privately to [support@faable.com](mailto:support@faable.com),
  not in a public issue

## License

[MIT](LICENSE) © Faable Cloud SLU
