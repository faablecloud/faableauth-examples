# Faable Auth + MCP server example (OAuth for a remote MCP server)

A remote [Model Context Protocol](https://modelcontextprotocol.io) server over Streamable HTTP that
only accepts access tokens Faable Auth issued for it, the way the MCP authorization spec asks.

Node.js 22+ · TypeScript · `@modelcontextprotocol/sdk` 1.32 · Express 5 · `jose` 6

## What it shows

- **Protected Resource Metadata** (RFC 9728) at `/.well-known/oauth-protected-resource/mcp` (and the root
  `/.well-known/oauth-protected-resource`), naming your tenant as the authorization server.
- **`401` with `WWW-Authenticate: Bearer resource_metadata="…"`** when the token is missing or invalid,
  so Claude, Claude Code or MCP Inspector can discover where to sign in.
- **Token validation with `jose`**: RS256 signature against your tenant's JWKS, `iss`, `exp`, and
  `aud` = the MCP server's own URL. A token issued for any other API is rejected.
- **A permission per tool, with step-up**: `whoami` works with any valid token; `list_orders` needs
  `read:orders`. Without it the tool isn't listed, and calling it gets `403 insufficient_scope`.
- The SDK's own `requireBearerAuth` middleware and `getOAuthProtectedResourceMetadataUrl` helper.

## Requirements

- Node.js 22.9 or newer.
- A Faable Auth tenant, and in the [dashboard](https://dashboard.faable.com) → your Auth tenant:
  - **APIs → Create API** with **Identifier** = the public URL of your MCP endpoint, exactly — scheme, host
    and path, no trailing slash, e.g. `https://mcp.example.com/mcp`. It can't be changed later, so put the
    final domain in front of the server first. Add the permission `read:orders` (its description is what
    users read on the consent screen), and choose the `access_token_authz` token dialect so tokens carry
    a `permissions` claim.
  - **Dynamic Client Registration** turned on for the tenant (it's off by default), so Claude and other
    MCP clients can register themselves on first connect. Optionally also **Client ID Metadata
    Documents**. Both are switched on through the Management API; the
    [guide, step 2](https://faable.com/docs/auth/guides/mcp-authorization#2-let-mcp-clients-register-themselves)
    has the calls. You don't create a client or list callback URLs for these clients: they register
    their own redirect URIs, and your users approve each one on the consent screen.
  - If you'd rather leave registration off, create a **public client** (Authorization Code + PKCE) in the
    dashboard and give its client id to the MCP client (see Claude Code below). Its Allowed Callback URLs
    must contain the redirect URI that client uses.

## Run it

```bash
git clone https://github.com/faablecloud/faableauth-examples.git
cd faableauth-examples/mcp-server
npm install
cp .env.example .env   # then fill in your tenant and the API identifier
npm run build
npm start              # MCP server on http://localhost:8000/mcp
```

The endpoint path comes from `FAABLE_AUTH_AUDIENCE` (`https://mcp.example.com/mcp` → `/mcp`).
In production the server runs behind your HTTPS domain; MCP clients such as Claude need a public HTTPS URL.

## Configuration

| Variable | Required | Meaning |
|---|---|---|
| `FAABLE_AUTH_DOMAIN` | yes | Your tenant, with or without `https://` (`your-domain.auth.faable.link`). This is the issuer and the authorization server. |
| `FAABLE_AUTH_AUDIENCE` | yes | The API identifier = this server's public MCP URL, e.g. `https://mcp.example.com/mcp`. Tokens must have it as `aud`. |
| `PORT` | no | Port to listen on. Default `8000`. |

## Try it

### Claude (claude.ai custom connector)

**Settings → Connectors → Add custom connector**, paste `https://mcp.example.com/mcp` and connect.
Claude reads the metadata, registers itself with your tenant, and opens your hosted login and then the
consent screen. Ask it "who am I?" to run `whoami`.

### Claude Code

```bash
claude mcp add --transport http faable-example https://mcp.example.com/mcp
```

Then run `/mcp` inside Claude Code, pick `faable-example` and authenticate in the browser that opens.
Without Dynamic Client Registration, pass the dashboard client and a fixed callback port, and add that
port's redirect URI to the client's Allowed Callback URLs:

```bash
claude mcp add --transport http --client-id <your-client-id> --callback-port 8080 \
  faable-example https://mcp.example.com/mcp
```

### MCP Inspector

```bash
npx @modelcontextprotocol/inspector
```

Choose transport **Streamable HTTP**, URL `https://mcp.example.com/mcp`, and use the OAuth settings to
sign in (with Dynamic Client Registration on, Inspector registers itself; otherwise enter your client id).
To call a tool directly with a token you already have:

```bash
npx @modelcontextprotocol/inspector --cli https://mcp.example.com/mcp --transport http \
  --header "Authorization: Bearer $TOKEN" --method tools/call --tool-name whoami
```

### Locally, without a tenant

The repo's mock tenant mints test tokens. From the repo root:

```bash
node scripts/mock-issuer.mjs &          # http://127.0.0.1:4010
cd mcp-server && npm run build
FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 FAABLE_AUTH_AUDIENCE=http://localhost:8000/mcp npm start
```

```bash
# Metadata
curl http://localhost:8000/.well-known/oauth-protected-resource/mcp
# {"resource":"http://localhost:8000/mcp","authorization_servers":["http://127.0.0.1:4010"],...}

# No token -> 401 + WWW-Authenticate: Bearer error="invalid_token", ..., resource_metadata="http://localhost:8000/.well-known/oauth-protected-resource/mcp"
curl -i -X POST http://localhost:8000/mcp -H 'content-type: application/json' -d '{}'

# A token for another API -> 401
TOKEN=$(curl -s 'http://127.0.0.1:4010/__mint?aud=https://api.example.com&scope=read:orders')

# A token for this server, with read:orders -> whoami and list_orders work
TOKEN=$(curl -s 'http://127.0.0.1:4010/__mint?aud=http://localhost:8000/mcp&scope=read:orders')
npx @modelcontextprotocol/inspector --cli http://localhost:8000/mcp --transport http \
  --header "Authorization: Bearer $TOKEN" --method tools/list

# Without read:orders, calling list_orders -> 403 + WWW-Authenticate: Bearer error="insufficient_scope", scope="read:orders", ...
```

## How it works

- [`src/auth.ts`](src/auth.ts) — the resource metadata, the `jose` token verifier plugged into the SDK's
  `requireBearerAuth`, and the per-tool permission check that answers `403 insufficient_scope`.
- [`src/tools.ts`](src/tools.ts) — the MCP server: `whoami` and `list_orders`, registered per request so
  `tools/list` only shows what the token may call. Tools read the caller from `extra.authInfo`.
- [`src/server.ts`](src/server.ts) — Express app: the metadata routes and a stateless Streamable HTTP
  transport on the endpoint path.

Notes:

- A tool is allowed when its permission is in the token's `permissions` **or** `scope` claim, both split on
  whitespace.
- The SDK's `mcpAuthMetadataRouter` isn't used: it also mirrors the authorization server's metadata on this
  server and only serves the path-suffixed metadata URL. Here the server publishes only its own
  metadata, at both paths, and clients discover your tenant from it.
- Don't forward the user's token to other APIs from a tool: get a
  [machine-to-machine token](https://faable.com/docs/auth/oauth-flows/client-credentials) for that API.

## Learn more

- [Add OAuth to your MCP server with Faable Auth](https://faable.com/docs/auth/guides/mcp-authorization)
- [Validate access tokens](https://faable.com/docs/auth/validate-access-tokens)
- [APIs](https://faable.com/docs/auth/apis) · [Clients](https://faable.com/docs/auth/clients)
- [MCP authorization specification](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization)
