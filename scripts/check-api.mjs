#!/usr/bin/env node
// Runs the same access-token checks against any API example in this repo.
//
// Every API example exposes the same three routes:
//   GET /api/public   no token needed                    -> 200
//   GET /api/private  any valid access token             -> 200 { sub, ... }
//   GET /api/orders   a token granting `read:orders`     -> 200, otherwise 403
//
// Start the mock issuer (node scripts/mock-issuer.mjs) and the example with
// FAABLE_AUTH_DOMAIN=http://127.0.0.1:4010 and FAABLE_AUTH_AUDIENCE=https://api.example.com, then:
//
//   node scripts/check-api.mjs http://127.0.0.1:8000
const API = (process.argv[2] ?? 'http://127.0.0.1:3000').replace(/\/$/, '')
const ISSUER = process.env.MOCK_ISSUER ?? 'http://127.0.0.1:4010'
const AUDIENCE = process.env.FAABLE_AUTH_AUDIENCE ?? 'https://api.example.com'

async function token(params) {
  const res = await fetch(`${ISSUER}/__mint?${new URLSearchParams({ aud: AUDIENCE, ...params })}`)
  if (!res.ok) throw new Error(`mock issuer answered ${res.status}; is it running on ${ISSUER}?`)
  return res.text()
}

const valid = await token({})
const cases = [
  ['public route, no token', '/api/public', null, 200],
  ['private route, no token', '/api/private', null, 401],
  ['private route, valid token', '/api/private', valid, 200],
  ['private route, malformed token', '/api/private', 'not-a-jwt', 401],
  ['private route, tampered signature', '/api/private', `${valid.slice(0, -4)}AAAA`, 401],
  ['private route, signed by another key', '/api/private', await token({ variant: 'wrong_key' }), 401],
  ['private route, unknown kid', '/api/private', await token({ variant: 'unknown_kid' }), 401],
  ['private route, alg none', '/api/private', await token({ variant: 'alg_none' }), 401],
  ['private route, expired', '/api/private', await token({ variant: 'expired' }), 401],
  ['private route, another issuer', '/api/private', await token({ variant: 'wrong_issuer' }), 401],
  ['private route, another audience', '/api/private', await token({ aud: 'https://other-api.example.com' }), 401],
  ['private route, userinfo-only token', '/api/private', await token({ aud: `${ISSUER}/userinfo` }), 401],
  ['orders, token without the scope', '/api/orders', valid, 403],
  ['orders, scope that only looks alike', '/api/orders', await token({ scope: 'read:orders_archive' }), 403],
  ['orders, scope granted', '/api/orders', await token({ scope: 'openid read:orders' }), 200],
  ['orders, permission granted', '/api/orders', await token({ permissions: 'read:orders' }), 200]
]

let failed = 0
for (const [name, path, bearer, expected] of cases) {
  const res = await fetch(`${API}${path}`, {
    headers: bearer ? { authorization: `Bearer ${bearer}` } : {}
  }).catch((error) => ({ status: `unreachable (${error.cause?.code ?? error.message})` }))
  const ok = res.status === expected
  if (!ok) failed++
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${String(res.status).padEnd(3)} ${name}${ok ? '' : ` (expected ${expected})`}`)
}

console.log(failed ? `\n${failed} of ${cases.length} checks failed` : `\nall ${cases.length} checks passed`)
process.exit(failed ? 1 : 0)
