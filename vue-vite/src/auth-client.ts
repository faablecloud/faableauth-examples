import { createClient } from '@faable/auth-js'

const domain = import.meta.env.VITE_FAABLE_AUTH_DOMAIN
const clientId = import.meta.env.VITE_FAABLE_AUTH_CLIENT_ID

if (!domain || !clientId) {
  throw new Error(
    'Set VITE_FAABLE_AUTH_DOMAIN and VITE_FAABLE_AUTH_CLIENT_ID in .env (see .env.example).'
  )
}

// One client for the whole app. On creation it recovers a stored session or,
// on the /callback URL, exchanges the PKCE ?code= for tokens.
export const auth = createClient({
  // With or without protocol: "acme.auth.faable.link" means https://acme.auth.faable.link
  domain,
  clientId,
  redirectUri: window.location.origin + '/callback',
  // Optional: bind the access token to your API so the API examples accept it.
  audience: import.meta.env.VITE_FAABLE_AUTH_AUDIENCE || undefined
})
