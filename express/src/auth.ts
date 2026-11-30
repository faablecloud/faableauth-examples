import type { NextFunction, Request, Response } from 'express'
import { type JWTPayload, createRemoteJWKSet, jwtVerify } from 'jose'
import { AUDIENCE, ISSUER } from './config.js'

export type AccessToken = JWTPayload & {
  scope?: string
  permissions?: string
  client_id?: string
}

declare global {
  namespace Express {
    interface Request {
      auth?: AccessToken
    }
  }
}

// The tenant's public keys. jose caches them and refetches when a token
// arrives with a `kid` it has not seen (key rotation).
const JWKS = createRemoteJWKSet(new URL(`${ISSUER}/.well-known/jwks.json`))

// 401 unless the request carries a valid access token for this API.
export async function checkJwt(req: Request, res: Response, next: NextFunction) {
  const token = /^Bearer\s+(\S+)$/i.exec(req.headers.authorization ?? '')?.[1]
  if (!token) {
    res.set('WWW-Authenticate', 'Bearer')
    res.status(401).json({ error: 'missing_token' })
    return
  }

  try {
    const { payload } = await jwtVerify<AccessToken>(token, JWKS, {
      issuer: ISSUER, // exact match, no trailing slash
      audience: AUDIENCE, // also rejects tokens requested without an audience (aud = <issuer>/userinfo)
      algorithms: ['RS256'] // never trust the alg in the token header
    })
    req.auth = payload // exp and nbf are checked by jwtVerify
    next()
  } catch {
    res.set('WWW-Authenticate', 'Bearer error="invalid_token"')
    res.status(401).json({ error: 'invalid_token' })
  }
}

// 403 unless the token grants `required` in `scope` or `permissions`.
// Both claims are space-separated strings: split them, never substring-match.
export const requireScope =
  (required: string) => (req: Request, res: Response, next: NextFunction) => {
    const granted = new Set(
      `${req.auth?.scope ?? ''} ${req.auth?.permissions ?? ''}`.split(/\s+/)
    )
    if (!granted.has(required)) {
      res.set('WWW-Authenticate', `Bearer error="insufficient_scope", scope="${required}"`)
      res.status(403).json({ error: 'insufficient_scope' })
      return
    }
    next()
  }
