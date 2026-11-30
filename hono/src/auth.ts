import { createMiddleware } from 'hono/factory'
import { type JWTPayload, createRemoteJWKSet, jwtVerify } from 'jose'
import { AUDIENCE, ISSUER } from './config.js'

export type AccessToken = JWTPayload & {
  scope?: string
  permissions?: string
  client_id?: string
}

// Lets handlers read the verified token with c.get('auth'), fully typed.
export type AuthEnv = { Variables: { auth: AccessToken } }

// The tenant's public keys. jose caches them and refetches when a token
// arrives with a `kid` it has not seen (key rotation).
const JWKS = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks.json`))

// 401 unless the request carries a valid access token for this API.
export const checkJwt = createMiddleware<AuthEnv>(async (c, next) => {
  const token = /^Bearer\s+(\S+)$/i.exec(c.req.header('Authorization') ?? '')?.[1]
  if (!token) {
    c.header('WWW-Authenticate', 'Bearer')
    return c.json({ error: 'missing_token' }, 401)
  }

  let payload: AccessToken
  try {
    ;({ payload } = await jwtVerify<AccessToken>(token, JWKS, {
      issuer: ISSUER, // exact match, no trailing slash
      audience: AUDIENCE, // also rejects tokens requested without an audience (aud = <issuer>/userinfo)
      algorithms: ['RS256'] // never trust the alg in the token header
    }))
  } catch {
    c.header('WWW-Authenticate', 'Bearer error="invalid_token"')
    return c.json({ error: 'invalid_token' }, 401)
  }

  c.set('auth', payload) // exp and nbf are checked by jwtVerify
  await next()
})

// 403 unless the token grants `required` in `scope` or `permissions`.
// Both claims are space-separated strings: split them, never substring-match.
export const requireScope = (required: string) =>
  createMiddleware<AuthEnv>(async (c, next) => {
    const auth = c.get('auth')
    const granted = new Set(`${auth.scope ?? ''} ${auth.permissions ?? ''}`.split(/\s+/))
    if (!granted.has(required)) {
      c.header('WWW-Authenticate', `Bearer error="insufficient_scope", scope="${required}"`)
      return c.json({ error: 'insufficient_scope' }, 403)
    }
    await next()
  })
