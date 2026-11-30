import cors from 'cors'
import express from 'express'
import { checkJwt, requireScope } from './auth.js'
import { AUDIENCE, ISSUER, PORT } from './config.js'

const app = express()

// Bearer tokens, no cookies: any origin may call the API, sending the Authorization header.
app.use('/api', cors({ allowedHeaders: ['Authorization', 'Content-Type'] }))

app.get('/api/public', (_req, res) => {
  res.json({ message: 'Public endpoint: no token needed.' })
})

app.get('/api/private', checkJwt, (req, res) => {
  const { sub, scope, permissions, client_id } = req.auth!
  res.json({ message: 'Private endpoint: your access token is valid.', sub, scope, permissions, client_id })
})

app.get('/api/orders', checkJwt, requireScope('read:orders'), (req, res) => {
  res.json({
    orders: [
      { id: 'ord_1001', item: 'Notebook', quantity: 2 },
      { id: 'ord_1002', item: 'Pen', quantity: 10 }
    ],
    sub: req.auth!.sub
  })
})

app.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`)
  console.log(`Accepting tokens from ${ISSUER} for audience ${AUDIENCE}`)
})
