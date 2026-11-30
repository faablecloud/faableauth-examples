import { useEffect, useState } from 'react'
import { auth } from './auth.ts'

export default function Callback() {
  const [message, setMessage] = useState('Signing you in…')

  useEffect(() => {
    // Waits for the code-for-tokens exchange the client already started (idempotent).
    auth.handleRedirectCallback().then(({ error, returnTo }) => {
      if (error) setMessage(`Sign-in failed: ${error.message}`)
      else window.location.replace(returnTo ?? '/')
    })
  }, [])

  return <p>{message}</p>
}
