import { auth } from './auth'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

// Calls one of the API examples with the current access token.
// getSession() refreshes an expired session before returning it.
export async function apiFetch(path: string): Promise<unknown> {
  const { data, error } = await auth.getSession()
  if (error || !data.session) throw new Error('Not signed in')

  const res = await fetch(`${API_URL}${path}`, {
    headers: { authorization: `Bearer ${data.session.access_token}` }
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} ${JSON.stringify(body)}`)
  return body
}
