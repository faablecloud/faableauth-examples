// Everything Faable Auth-specific lives here: the Protected Resource Metadata document, the
// WWW-Authenticate challenges and the access token check. See
// https://faable.com/docs/auth/guides/mcp-authorization (steps 3, 4 and 5).
import type { NextFunction, Request, RequestHandler, Response } from 'express'
import { createRemoteJWKSet, jwtVerify } from 'jose'
import { requireBearerAuth } from '@modelcontextprotocol/sdk/server/auth/middleware/bearerAuth.js'
import { getOAuthProtectedResourceMetadataUrl } from '@modelcontextprotocol/sdk/server/auth/router.js'
import { InvalidTokenError } from '@modelcontextprotocol/sdk/server/auth/errors.js'
import type { OAuthTokenVerifier } from '@modelcontextprotocol/sdk/server/auth/provider.js'
import type { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js'

function required(name: string): string {
  const value = process.env[name]?.trim()
  if (!value) throw new Error(`Missing environment variable ${name}. Copy .env.example to .env and fill it in.`)
  return value
}

// FAABLE_AUTH_DOMAIN may come with or without a protocol; the issuer never has a trailing slash.
function normalizeIssuer(domain: string): string {
  const url = /^https?:\/\//i.test(domain) ? domain : `https://${domain}`
  return url.replace(/\/+$/, '')
}

export const ISSUER = normalizeIssuer(required('FAABLE_AUTH_DOMAIN'))

// The API identifier you registered in Faable Auth. For an MCP server it is the server's own
// canonical URL, e.g. https://mcp.example.com/mcp: clients send it as `resource` and the token
// comes back with that `aud`.
export const RESOURCE = required('FAABLE_AUTH_AUDIENCE')
export const MCP_PATH = new URL(RESOURCE).pathname

// https://mcp.example.com/mcp -> https://mcp.example.com/.well-known/oauth-protected-resource/mcp
export const METADATA_URL = getOAuthProtectedResourceMetadataUrl(new URL(RESOURCE))

// What each tool needs. A token gets it through its `scope` or its `permissions` claim.
export const TOOL_PERMISSION: Record<string, string | undefined> = {
  whoami: undefined,
  list_orders: 'read:orders'
}

// RFC 9728 Protected Resource Metadata: tells MCP clients which authorization server to use.
export const protectedResourceMetadata = {
  resource: RESOURCE,
  authorization_servers: [ISSUER],
  scopes_supported: Object.values(TOOL_PERMISSION).filter((p): p is string => Boolean(p)),
  bearer_methods_supported: ['header'],
  resource_name: 'Faable Auth MCP server example'
}

const JWKS = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks.json`))

// `scope` and `permissions` are space-separated strings: split them, never substring-match.
const splitClaim = (value: unknown) => (typeof value === 'string' ? value.split(/\s+/).filter(Boolean) : [])

const verifier: OAuthTokenVerifier = {
  async verifyAccessToken(token: string): Promise<AuthInfo> {
    try {
      const { payload } = await jwtVerify(token, JWKS, {
        issuer: ISSUER,
        audience: RESOURCE, // the check that matters most: only tokens issued for this server
        algorithms: ['RS256']
      })
      const scopes = [...new Set([...splitClaim(payload.scope), ...splitClaim(payload.permissions)])]
      return {
        token,
        clientId: String(payload.client_id ?? payload.azp ?? ''),
        scopes,
        expiresAt: payload.exp,
        resource: new URL(RESOURCE),
        extra: { sub: payload.sub }
      }
    } catch (error) {
      // The message ends up inside a quoted WWW-Authenticate parameter: keep quotes out of it.
      throw new InvalidTokenError(error instanceof Error ? error.message.replaceAll('"', "'") : 'Invalid token')
    }
  }
}

// The SDK's middleware: no token or a bad one -> 401 with
// WWW-Authenticate: Bearer error="invalid_token", ..., resource_metadata="<METADATA_URL>"
export const requireToken: RequestHandler = requireBearerAuth({
  verifier,
  resourceMetadataUrl: METADATA_URL,
  expectedResource: new URL(RESOURCE)
})

export const canCall = (auth: AuthInfo | undefined, tool: string) => {
  const permission = TOOL_PERMISSION[tool]
  return permission === undefined || Boolean(auth?.scopes.includes(permission))
}

// Step-up: a tools/call for a tool the token can't use is answered 403 insufficient_scope with
// the scope it is missing, so the client can send the user back to the consent screen for it.
export function requireToolPermission(req: Request, res: Response, next: NextFunction) {
  const messages: unknown[] = Array.isArray(req.body) ? req.body : [req.body]
  for (const message of messages) {
    if (!message || typeof message !== 'object') continue
    const { method, params } = message as { method?: unknown; params?: { name?: unknown } }
    if (method !== 'tools/call' || typeof params?.name !== 'string') continue
    if (!canCall(req.auth, params.name)) {
      const missing = TOOL_PERMISSION[params.name]
      res.set(
        'WWW-Authenticate',
        `Bearer error="insufficient_scope", scope="${missing}", resource_metadata="${METADATA_URL}"`
      )
      return res.status(403).json({ error: 'insufficient_scope', error_description: `${params.name} needs ${missing}` })
    }
  }
  next()
}
