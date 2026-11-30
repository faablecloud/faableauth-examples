import { createClient, type Session } from '@faable/auth-js'

// The `.client` suffix makes Nuxt run this plugin only in the browser:
// the SDK uses window, localStorage and PKCE, which don't exist during SSR.
export default defineNuxtPlugin(() => {
  const config = useRuntimeConfig().public

  if (!config.faableAuthDomain || !config.faableAuthClientId) {
    throw new Error(
      'Set NUXT_PUBLIC_FAABLE_AUTH_DOMAIN and NUXT_PUBLIC_FAABLE_AUTH_CLIENT_ID (see .env.example).'
    )
  }

  // On creation the client recovers a stored session or, on the /callback
  // URL, exchanges the PKCE ?code= for tokens.
  const auth = createClient({
    // With or without protocol: "acme.auth.faable.link" means https://acme.auth.faable.link
    domain: config.faableAuthDomain,
    clientId: config.faableAuthClientId,
    redirectUri: window.location.origin + '/callback',
    // Optional: bind the access token to your API so the API examples accept it.
    audience: config.faableAuthAudience || undefined
  })

  // Shared, SSR-safe state read by useAuth(). Subscribed once, here, for the
  // app's lifetime: login, token refresh, logout and changes in other tabs.
  const session = useState<Session | null>('faable-session', () => null)
  const ready = useState('faable-ready', () => false)

  auth.onAuthStateChange((_event, next) => {
    session.value = next
  })

  // Seed the initial value once (also auto-refreshes an expired session).
  auth.getSession().then(({ data }) => {
    session.value = data.session
    ready.value = true
  })

  return {
    provide: { auth }
  }
})
