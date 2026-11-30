import { auth } from './auth-client'

const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/+$/, '')

// Calls one of the API examples with the current access token.
export async function apiFetch(path: string): Promise<unknown> {
  // Read the token fresh before each call: getSession() refreshes an expired one.
  const { data, error } = await auth.getSession()
  if (error || !data.session) throw new Error('Not signed in')

  const res = await fetch(`${API_URL}${path}`, {
    headers: { authorization: `Bearer ${data.session.access_token}` }
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const challenge = res.headers.get('www-authenticate')
    throw new Error(`${res.status} ${res.statusText}${challenge ? ` (${challenge})` : ''}`)
  }
  return body
}

export { API_URL }
