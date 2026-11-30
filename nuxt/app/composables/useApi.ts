// Calls one of the API examples with the current access token.
// Call useApi() in setup, then use the returned function in event handlers.
export function useApi() {
  const { $auth } = useNuxtApp()
  const apiUrl = useRuntimeConfig().public.apiUrl.replace(/\/+$/, '')

  async function apiFetch(path: string): Promise<unknown> {
    if (!$auth) throw new Error('The auth client only runs in the browser')
    // Read the token fresh before each call: getSession() refreshes an expired one.
    const { data, error } = await $auth.getSession()
    if (error || !data.session) throw new Error('Not signed in')

    const res = await fetch(`${apiUrl}${path}`, {
      headers: { authorization: `Bearer ${data.session.access_token}` }
    })
    const body = await res.json().catch(() => null)
    if (!res.ok) {
      const challenge = res.headers.get('www-authenticate')
      throw new Error(`${res.status} ${res.statusText}${challenge ? ` (${challenge})` : ''}`)
    }
    return body
  }

  return { apiUrl, apiFetch }
}
