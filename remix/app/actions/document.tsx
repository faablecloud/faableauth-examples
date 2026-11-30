import type { Handle, RemixNode } from 'remix/component'
import { css } from 'remix/component'

import { routes } from '../routes.ts'

export interface DocumentProps {
  children?: RemixNode
  title?: string
}

export function Document(handle: Handle<DocumentProps>) {
  return () => {
    let { children, title = 'Faable Auth + Remix' } = handle.props

    return (
      <html lang="en">
        <head>
          <meta charSet="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <meta name="color-scheme" content="light dark" />
          <title>{title}</title>
        </head>
        <body
          mix={css({
            margin: 0,
            fontFamily: 'system-ui, -apple-system, "Segoe UI", sans-serif',
            lineHeight: 1.5,
          })}
        >
          <main mix={css({ maxWidth: '40rem', margin: '4rem auto', padding: '0 1rem' })}>
            <h1 mix={css({ fontSize: '1.5rem' })}>Faable Auth + Remix</h1>
            <nav mix={css({ display: 'flex', gap: '1rem', marginBottom: '1.5rem' })}>
              <a href={routes.home.href()}>Home</a>
              <a href={routes.dashboard.href()}>Dashboard</a>
            </nav>
            {children}
          </main>
        </body>
      </html>
    )
  }
}

export const button = css({
  display: 'inline-block',
  font: 'inherit',
  padding: '0.5rem 1rem',
  border: '1px solid #7270ee',
  borderRadius: '6px',
  background: '#7270ee',
  color: '#fff',
  textDecoration: 'none',
  cursor: 'pointer',
})

export const secondaryButton = css({ background: 'transparent', color: 'inherit' })

export const pre = css({
  padding: '1rem',
  borderRadius: '6px',
  background: 'rgba(127, 127, 127, 0.12)',
  overflowX: 'auto',
  fontSize: '0.85rem',
})
