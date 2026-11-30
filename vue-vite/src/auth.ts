import type { Session } from '@faable/auth-js'
import { computed, ref } from 'vue'
import { auth } from './auth-client'

// Module scope: every component that calls useAuth() shares this session.
const session = ref<Session | null>(null)
const loading = ref(true)

// Keep the ref in sync with every auth change (login, refresh, logout, other tabs).
auth.onAuthStateChange((_event, next) => {
  session.value = next
})

// Seed the initial value once (also auto-refreshes an expired session).
auth.getSession().then(({ data }) => {
  session.value = data.session
  loading.value = false
})

export function useAuth() {
  return {
    session,
    loading,
    user: computed(() => session.value?.user ?? null),
    // Redirects to the tenant's hosted login (Authorization Code + PKCE).
    signIn: () => auth.signIn(),
    // Clears the local session and the SSO session, then comes back here.
    signOut: () =>
      auth.signOut({ scope: 'global', returnTo: window.location.origin })
  }
}
