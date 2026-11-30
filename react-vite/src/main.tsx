import { SessionContextProvider } from '@faable/auth-helpers-react'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import { auth } from './auth.ts'
import './style.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SessionContextProvider faableauthClient={auth}>
      <App />
    </SessionContextProvider>
  </StrictMode>
)
