import cors from '@fastify/cors'
import faableAuth from '@faable/auth-sdk/fastify'
import Fastify from 'fastify'
import { AUDIENCE, DOMAIN, PORT } from './config.js'
import { requireScope } from './scope.js'

const app = Fastify({ logger: true })

// Bearer tokens, no cookies: any origin may call the API, sending the Authorization header.
await app.register(cors, { allowedHeaders: ['Authorization', 'Content-Type'] })

// Verifies signature, issuer, audience and expiry of every token.
await app.register(faableAuth, { domain: DOMAIN, audience: AUDIENCE })

app.get('/api/public', async () => ({ message: 'Public endpoint: no token needed.' }))

app.get('/api/private', { preHandler: app.faableAuth() }, async (req) => {
  const { sub, scope, permissions, client_id } = req.user
  return { message: 'Private endpoint: your access token is valid.', sub, scope, permissions, client_id }
})

// On an API with the `access_token_authz` dialect, the plugin checks the permission itself:
// `preHandler: app.faableAuth({ permissions: ['read:orders'] })`.
app.get('/api/orders', { preHandler: [app.faableAuth(), requireScope('read:orders')] }, async (req) => ({
  orders: [
    { id: 'ord_1001', item: 'Notebook', quantity: 2 },
    { id: 'ord_1002', item: 'Pen', quantity: 10 }
  ],
  sub: req.user_id
}))

await app.listen({ port: PORT, host: '0.0.0.0' })
