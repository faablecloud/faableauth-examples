// A remote MCP server over Streamable HTTP, protected by Faable Auth.
import express from 'express'
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js'
import { ISSUER, MCP_PATH, METADATA_URL, RESOURCE, protectedResourceMetadata, requireToken, requireToolPermission } from './auth.js'
import { createServer } from './tools.js'

const PORT = Number(process.env.PORT ?? 8000)
const app = express()

// Browser-based clients (MCP Inspector in direct mode) need CORS and to read our headers.
app.use((req, res, next) => {
  res.set({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Expose-Headers': 'WWW-Authenticate, Mcp-Session-Id, Mcp-Protocol-Version'
  })
  if (req.method === 'OPTIONS') return res.sendStatus(204)
  next()
})

// Protected Resource Metadata: the spec's path for a resource with a path, plus the root one
// some clients try first.
app.get(new URL(METADATA_URL).pathname, (_req, res) => res.json(protectedResourceMetadata))
app.get('/.well-known/oauth-protected-resource', (_req, res) => res.json(protectedResourceMetadata))

// Stateless Streamable HTTP: every POST carries its own token and gets a fresh server.
app.post(MCP_PATH, express.json(), requireToken, requireToolPermission, async (req, res) => {
  const server = createServer(req.auth)
  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined })
  res.on('close', () => {
    void transport.close()
    void server.close()
  })
  try {
    await server.connect(transport)
    await transport.handleRequest(req, res, req.body)
  } catch (error) {
    console.error(error)
    if (!res.headersSent) {
      res.status(500).json({ jsonrpc: '2.0', error: { code: -32603, message: 'Internal server error' }, id: null })
    }
  }
})

// No sessions, so no server-to-client stream (GET) and nothing to end (DELETE).
app.all(MCP_PATH, requireToken, (_req, res) => {
  res.set('Allow', 'POST').status(405).json({ jsonrpc: '2.0', error: { code: -32000, message: 'Method not allowed' }, id: null })
})

app.listen(PORT, () => {
  console.log(`MCP server on http://localhost:${PORT}${MCP_PATH}`)
  console.log(`  resource (API identifier): ${RESOURCE}`)
  console.log(`  authorization server:      ${ISSUER}`)
  console.log(`  resource metadata:         ${METADATA_URL}`)
})
