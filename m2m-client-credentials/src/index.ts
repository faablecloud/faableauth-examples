import { API_URL } from './config.js'
import { getAccessToken } from './token.js'

async function getOrders() {
  const token = await getAccessToken()
  const res = await fetch(`${API_URL}/api/orders`, {
    headers: { authorization: `Bearer ${token}` }
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const reason = res.headers.get('www-authenticate') ?? JSON.stringify(body)
    throw new Error(`GET /api/orders answered ${res.status}: ${reason}`)
  }
  return body
}

try {
  // The first call requests a token; the second reuses the cached one.
  console.log(JSON.stringify(await getOrders(), null, 2))
  await getOrders()
  console.log('Second call succeeded with the same token')
} catch (error) {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
}
