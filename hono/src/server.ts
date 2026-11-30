import { serve } from '@hono/node-server'
import { app } from './app.js'
import { AUDIENCE, ISSUER, PORT } from './config.js'

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`API listening on http://localhost:${info.port}`)
  console.log(`Accepting tokens from ${ISSUER} for audience ${AUDIENCE}`)
})
