import type { ServerUser } from '@faable/auth-js/nextjs'
import type { Handle } from 'remix/component'
import { css } from 'remix/component'

import { routes } from '../routes.ts'
import { Document, button, pre, secondaryButton } from './document.tsx'

export function HomePage(handle: Handle<{ user: ServerUser | null; apiResult?: unknown }>) {
  return () => {
    let { user, apiResult } = handle.props

    if (user == null) {
      return (
        <Document>
          <p>You are not signed in.</p>
          <a href={routes.login.href()} mix={button}>
            Sign in
          </a>
        </Document>
      )
    }

    return (
      <Document>
        <p>
          Signed in as <strong>{user.name || user.email || user.sub}</strong>
          {user.name && user.email ? ` (${user.email})` : null}
        </p>
        <div mix={css({ display: 'flex', gap: '0.5rem' })}>
          <form method="post" action={routes.callApi.href()}>
            <button type="submit" mix={button}>
              Call API
            </button>
          </form>
          <form method="post" action={routes.logout.href()}>
            <button type="submit" mix={[button, secondaryButton]}>
              Sign out
            </button>
          </form>
        </div>
        {apiResult === undefined ? null : <pre mix={pre}>{JSON.stringify(apiResult, null, 2)}</pre>}
      </Document>
    )
  }
}

export function DashboardPage(handle: Handle<{ user: ServerUser }>) {
  return () => (
    <Document title="Dashboard · Faable Auth + Remix">
      <h2>Dashboard</h2>
      <p>Only signed-in users get this page. Claims of your verified id_token:</p>
      <pre mix={pre}>{JSON.stringify(handle.props.user, null, 2)}</pre>
    </Document>
  )
}
