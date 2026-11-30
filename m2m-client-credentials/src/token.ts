import { AUDIENCE, CLIENT_ID, CLIENT_SECRET, ISSUER, SCOPE } from './config.js'

type TokenResponse = {
  access_token: string
  token_type: 'Bearer'
  expires_in: number
  scope?: string
}

// Refresh this long before the token actually expires, so a request never
// leaves with a token that dies on the way.
const REFRESH_MARGIN_MS = 60_000

let cached: { token: string; expiresAt: number } | null = null

/**
 * Returns an access token for AUDIENCE, requesting a new one only when there is
 * none cached or the cached one is about to expire. The token endpoint is
 * rate-limited per client: never request a token per API call.
 */
export async function getAccessToken(): Promise<string> {
  if (cached && cached.expiresAt - REFRESH_MARGIN_MS > Date.now()) {
    console.log('Reusing the cached access token')
    return cached.token
  }

  const res = await fetch(`${ISSUER}/oauth/token`, {
    method: 'POST',
    // application/json works too; this is the form encoding RFC 6749 specifies.
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
      audience: AUDIENCE, // without it, the token is only good for /userinfo
      scope: SCOPE
    })
  })

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string; error_description?: string }
    throw new Error(
      `Token request failed (${res.status}): ${body.error ?? 'unknown_error'}${body.error_description ? ` - ${body.error_description}` : ''}`
    )
  }

  const { access_token, expires_in, scope } = (await res.json()) as TokenResponse
  cached = { token: access_token, expiresAt: Date.now() + expires_in * 1000 }
  console.log(`Got a new access token (expires in ${expires_in}s, scope "${scope ?? ''}")`)
  return access_token
}
