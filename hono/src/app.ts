import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { type AuthEnv, checkJwt, requireScope } from './auth.js'

export const app = new Hono<AuthEnv>()

// Bearer tokens, no cookies: any origin may call the API, sending the Authorization header.
app.use('/api/*', cors({ origin: '*', allowHeaders: ['Authorization', 'Content-Type'] }))

app.get('/api/public', (c) => c.json({ message: 'Public endpoint: no token needed.' }))

app.get('/api/private', checkJwt, (c) => {
  const { sub, scope, permissions, client_id } = c.get('auth')
  return c.json({ message: 'Private endpoint: your access token is valid.', sub, scope, permissions, client_id })
})

app.get('/api/orders', checkJwt, requireScope('read:orders'), (c) =>
  c.json({
    orders: [
      { id: 'ord_1001', item: 'Notebook', quantity: 2 },
      { id: 'ord_1002', item: 'Pen', quantity: 10 }
    ],
    sub: c.get('auth').sub
  })
)
