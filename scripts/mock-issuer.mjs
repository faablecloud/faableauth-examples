#!/usr/bin/env node
// A local stand-in for a Faable Auth tenant, for testing the API examples without a real one.
//
// It publishes OpenID metadata and a JWKS like a tenant does, issues client-credentials tokens,
// and mints test tokens (good and deliberately broken) on GET /__mint. Never use it in production:
// it hands out tokens to anyone who asks.
//
//   node scripts/mock-issuer.mjs            # listens on http://127.0.0.1:4010
//   PORT=5000 node scripts/mock-issuer.mjs
//
// Point an example at it with FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010.
import { createServer } from 'node:http'
import { generateKeyPairSync, randomUUID, sign } from 'node:crypto'

const PORT = Number(process.env.PORT ?? 4010)
const ISSUER = `http://127.0.0.1:${PORT}`
// A new kid on every start: an API that cached the previous run's JWKS fetches the new key
// instead of failing every signature check.
const KID = `mock-${randomUUID().slice(0, 8)}`

const good = generateKeyPairSync('rsa', { modulusLength: 2048 })
const rogue = generateKeyPairSync('rsa', { modulusLength: 2048 }) // not in the JWKS

const b64url = (input) => Buffer.from(input).toString('base64url')

function jwt(claims, { key = good.privateKey, header = {} } = {}) {
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: KID, ...header }))
  const body = b64url(JSON.stringify(claims))
  if (header.alg === 'none') return `${head}.${body}.`
  const signature = sign('RSA-SHA256', Buffer.from(`${head}.${body}`), key)
  return `${head}.${body}.${signature.toString('base64url')}`
}

function claimsFor({ sub = 'user_mock000000000000000001', aud, scope = '', permissions, ttl = 3600, iss = ISSUER, clientId = 'mock-client' }) {
  const now = Math.floor(Date.now() / 1000)
  const claims = { sub, scope, client_id: clientId, jti: randomUUID(), account: 'account_mock', aud, iss, iat: now, exp: now + ttl }
  if (permissions !== undefined) claims.permissions = permissions
  return claims
}

// GET /__mint?aud=...&scope=...&permissions=...&variant=valid|expired|wrong_issuer|wrong_key|alg_none|unknown_kid
function mint(params) {
  const aud = params.get('aud') ?? 'https://api.example.com'
  const base = {
    aud,
    scope: params.get('scope') ?? 'openid profile email',
    permissions: params.get('permissions') ?? undefined,
    sub: params.get('sub') ?? undefined
  }
  switch (params.get('variant') ?? 'valid') {
    case 'expired': return jwt(claimsFor({ ...base, ttl: -120 }))
    case 'wrong_issuer': return jwt(claimsFor({ ...base, iss: 'https://someone-else.auth.faable.link' }))
    case 'wrong_key': return jwt(claimsFor(base), { key: rogue.privateKey })
    case 'alg_none': return jwt(claimsFor(base), { header: { alg: 'none' } })
    case 'unknown_kid': return jwt(claimsFor(base), { key: rogue.privateKey, header: { kid: 'not-published' } })
    default: return jwt(claimsFor(base))
  }
}

async function readBody(req) {
  let raw = ''
  for await (const chunk of req) raw += chunk
  if ((req.headers['content-type'] ?? '').includes('application/json')) return JSON.parse(raw || '{}')
  return Object.fromEntries(new URLSearchParams(raw))
}

const send = (res, status, body) => {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

createServer(async (req, res) => {
  const url = new URL(req.url, ISSUER)
  try {
    if (url.pathname === '/.well-known/openid-configuration') {
      return send(res, 200, {
        issuer: ISSUER,
        authorization_endpoint: `${ISSUER}/authorize`,
        token_endpoint: `${ISSUER}/oauth/token`,
        userinfo_endpoint: `${ISSUER}/userinfo`,
        jwks_uri: `${ISSUER}/.well-known/jwks.json`,
        grant_types_supported: ['authorization_code', 'refresh_token', 'client_credentials'],
        id_token_signing_alg_values_supported: ['RS256']
      })
    }
    if (url.pathname === '/.well-known/jwks.json') {
      const jwk = good.publicKey.export({ format: 'jwk' })
      return send(res, 200, { keys: [{ ...jwk, kid: KID, use: 'sig', alg: 'RS256' }] })
    }
    if (url.pathname === '/oauth/token' && req.method === 'POST') {
      const body = await readBody(req)
      if (body.grant_type !== 'client_credentials') return send(res, 400, { error: 'unsupported_grant_type' })
      if (!body.client_id || !body.client_secret) return send(res, 401, { error: 'invalid_client' })
      const token = jwt(claimsFor({ sub: body.client_id, clientId: body.client_id, aud: body.audience ?? `${ISSUER}/userinfo`, scope: body.scope ?? '', ttl: 300 }))
      return send(res, 200, { access_token: token, token_type: 'Bearer', expires_in: 300, scope: body.scope ?? '' })
    }
    if (url.pathname === '/__mint') {
      res.writeHead(200, { 'content-type': 'text/plain' })
      return res.end(mint(url.searchParams))
    }
    send(res, 404, { error: 'not_found' })
  } catch (error) {
    send(res, 500, { error: 'server_error', message: String(error) })
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`mock Faable Auth issuer on ${ISSUER}`)
})
