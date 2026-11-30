// The MCP server itself: two tools that read who is calling from the verified access token.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { AuthInfo } from '@modelcontextprotocol/sdk/server/auth/types.js'
import { canCall } from './auth.js'

const json = (value: unknown) => ({ content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }] })

// One server per request, with only the tools this token may call (step 5 of the guide).
export function createServer(auth: AuthInfo | undefined): McpServer {
  const server = new McpServer({ name: 'faable-auth-mcp-example', version: '1.0.0' })

  server.registerTool(
    'whoami',
    {
      title: 'Who am I',
      description: 'Returns the signed-in user (sub), the client and the scopes of the access token.',
      annotations: { readOnlyHint: true }
    },
    async ({ authInfo }) =>
      json({ sub: authInfo?.extra?.sub, client_id: authInfo?.clientId, scopes: authInfo?.scopes })
  )

  if (canCall(auth, 'list_orders')) {
    server.registerTool(
      'list_orders',
      {
        title: 'List orders',
        description: "Lists the signed-in user's orders. Needs the read:orders permission.",
        annotations: { readOnlyHint: true }
      },
      async ({ authInfo }) =>
        json({
          sub: authInfo?.extra?.sub,
          orders: [
            { id: 'ord_1001', item: 'Notebook', total: 12.5, status: 'shipped' },
            { id: 'ord_1002', item: 'Desk lamp', total: 39.9, status: 'processing' }
          ]
        })
    )
  }

  return server
}
