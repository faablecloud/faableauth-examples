import { createController } from 'remix/router'

import { API_URL, faableAuth } from '../auth.ts'
import { requireUser } from '../middleware.ts'
import { routes } from '../routes.ts'
import { DashboardPage, HomePage } from './pages.tsx'

export default createController(routes, {
  actions: {
    home(context) {
      let user = context.auth.ok ? context.auth.identity : null
      return context.render(<HomePage user={user} />)
    },

    // "Call API": the server calls the API with the user's access token, which
    // never reaches the browser. getAccessToken() refreshes it first when it is
    // about to expire and returns the Set-Cookie values of the new session.
    async callApi(context) {
      let token = await faableAuth().getAccessToken(context.request)
      if (token == null) {
        return context.render(<HomePage user={null} />, { status: 401 })
      }

      let headers = new Headers({ 'Cache-Control': 'no-store' })
      for (let cookie of token.setCookie) headers.append('Set-Cookie', cookie)

      let url = `${API_URL}/api/private`
      let apiResult: unknown
      try {
        let res = await fetch(url, {
          headers: { Authorization: `Bearer ${token.accessToken}` },
        })
        let text = await res.text()
        let body: unknown = text
        try {
          body = JSON.parse(text)
        } catch {}
        apiResult = { url, status: res.status, body }
      } catch (error) {
        apiResult = { url, error: (error as Error).message }
      }

      return context.render(<HomePage user={token.session.user} apiResult={apiResult} />, { headers })
    },

    // Protected: requireUser redirects anonymous visitors to /login?returnTo=/dashboard.
    dashboard: {
      middleware: [requireUser],
      handler(context) {
        return context.render(<DashboardPage user={context.auth.identity} />)
      },
    },

    // GET /login?returnTo=/dashboard: stores state, nonce and the PKCE verifier
    // in an encrypted HttpOnly cookie and redirects to https://<domain>/authorize.
    login(context) {
      return faableAuth().handleLogin(context.request)
    },

    // GET /callback?code&state: checks state, exchanges the code (with the
    // PKCE verifier) at /oauth/token, verifies the id_token against the tenant
    // JWKS, sets the encrypted `faable_session` cookie and redirects back.
    callback(context) {
      return faableAuth().handleCallback(context.request)
    },

    // POST /logout: clears the session cookie and sends the browser through
    // the tenant's /logout, which ends the SSO session and comes back to `/`.
    logout(context) {
      return faableAuth().handleLogout(context.request)
    },
  },
})
