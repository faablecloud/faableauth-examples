import { createFaableAuth, type FaableAuthNext } from '@faable/auth-js/nextjs'

import { routes } from './routes.ts'

// The `./nextjs` entry of @faable/auth-js is named after Next.js, but its
// server client only speaks Web `Request`/`Response` and cookies: the same
// objects a Remix action receives and returns. Nothing here imports Next.

let instance: FaableAuthNext | undefined

// Created on first use. Reads FAABLE_AUTH_DOMAIN, FAABLE_AUTH_CLIENT_ID,
// FAABLE_AUTH_CLIENT_SECRET, FAABLE_AUTH_SECRET and FAABLE_AUTH_BASE_URL
// from the environment.
export function faableAuth(): FaableAuthNext {
  instance ??= createFaableAuth({
    routes: {
      login: routes.login.href(),
      callback: routes.callback.href(),
      logout: routes.logout.href(),
    },
    // Optional: bind the access token to your API so it accepts it.
    authorizationParams: {
      audience: process.env.FAABLE_AUTH_AUDIENCE || undefined,
    },
  })
  return instance
}

export const API_URL = process.env.API_URL || 'http://localhost:8000'
