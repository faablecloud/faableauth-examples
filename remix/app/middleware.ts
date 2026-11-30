import type { ServerUser } from '@faable/auth-js/nextjs'
import { auth, requireAuth, type AuthScheme } from 'remix/middleware/auth'
import { redirect } from 'remix/response/redirect'

import { faableAuth } from './auth.ts'
import { routes } from './routes.ts'

// An auth scheme over the encrypted `faable_session` cookie that
// @faable/auth-js wrote at /callback: no cookie (or a forged one) is anonymous.
const faableSession: AuthScheme<ServerUser> = {
  name: 'faable-session',
  async authenticate(context) {
    let session = await faableAuth().getSession(context.request)
    if (session == null) return
    return { status: 'success', identity: session.user }
  },
}

// Resolves `context.auth` on every request.
export const loadAuth = auth({ schemes: [faableSession] })

// Route protection: anonymous visitors go to /login and come back here.
export const requireUser = requireAuth<ServerUser>({
  onFailure(context) {
    let returnTo = context.url.pathname + context.url.search
    return redirect(`${routes.login.href()}?returnTo=${encodeURIComponent(returnTo)}`)
  },
})
