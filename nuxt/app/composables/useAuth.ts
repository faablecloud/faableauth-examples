import type { Session } from '@faable/auth-js'

export function useAuth() {
  // Only defined in the browser (it comes from a client plugin).
  const { $auth } = useNuxtApp()
  const session = useState<Session | null>('faable-session', () => null)
  const ready = useState('faable-ready', () => false)

  return {
    auth: $auth,
    session,
    ready,
    user: computed(() => session.value?.user ?? null),
    // Redirects to the tenant's hosted login (Authorization Code + PKCE).
    signIn: () => $auth?.signIn(),
    // Clears the local session and the SSO session, then comes back here.
    signOut: () =>
      $auth?.signOut({ scope: 'global', returnTo: window.location.origin })
  }
}
