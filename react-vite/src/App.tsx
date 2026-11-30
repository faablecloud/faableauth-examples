import { useSessionContext, useUser } from '@faable/auth-helpers-react'
import { useState } from 'react'
import { apiFetch } from './api.ts'
import { auth } from './auth.ts'
import Callback from './Callback.tsx'

export default function App() {
  const { isLoading, session, error } = useSessionContext()
  const user = useUser()
  const [result, setResult] = useState<string | null>(null)

  // The /callback route completes the login.
  if (window.location.pathname === '/callback') return <Callback />

  if (isLoading) return <p>Loading…</p>
  if (error) return <p className="error">Auth error: {error.message}</p>

  if (!session) {
    return (
      <>
        <h1>Faable Auth + React</h1>
        <p>You are signed out.</p>
        <button onClick={() => auth.signIn()}>Sign in</button>
      </>
    )
  }

  async function callApi() {
    setResult('Calling /api/private…')
    try {
      setResult(JSON.stringify(await apiFetch('/api/private'), null, 2))
    } catch (err) {
      setResult(String(err))
    }
  }

  return (
    <>
      <h1>Faable Auth + React</h1>
      <p>
        Signed in as <strong>{user?.name || user?.email}</strong>
      </p>
      <p className="muted">{user?.email}</p>
      <div className="actions">
        <button onClick={callApi}>Call API</button>
        <button
          className="secondary"
          onClick={() => auth.signOut({ scope: 'global', returnTo: window.location.origin })}
        >
          Sign out
        </button>
      </div>
      {result && <pre>{result}</pre>}
    </>
  )
}
