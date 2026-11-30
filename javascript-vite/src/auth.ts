import { createClient } from '@faable/auth-js'

const domain = import.meta.env.VITE_FAABLE_AUTH_DOMAIN
const clientId = import.meta.env.VITE_FAABLE_AUTH_CLIENT_ID
if (!domain || !clientId) {
  throw new Error('Set VITE_FAABLE_AUTH_DOMAIN and VITE_FAABLE_AUTH_CLIENT_ID in .env (see .env.example)')
}

export const auth = createClient({
  // With or without protocol: `acme.auth.faable.link` or `https://acme.auth.faable.link`
  domain,
  clientId,
  redirectUri: window.location.origin + '/callback',
  // Optional: bind the access token to your API so its `aud` matches
  audience: import.meta.env.VITE_FAABLE_AUTH_AUDIENCE || undefined
})
