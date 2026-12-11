import type { preHandlerAsyncHookHandler } from 'fastify'

// 403 unless the token grants `required` in `scope` or `permissions`.
// Both claims are space-separated strings: split them, never substring-match.
export const requireScope =
  (required: string): preHandlerAsyncHookHandler =>
  async (req, reply) => {
    const granted = new Set(`${req.user.scope ?? ''} ${req.user.permissions ?? ''}`.split(/\s+/))
    if (!granted.has(required)) {
      return reply
        .code(403)
        .header('www-authenticate', `Bearer error="insufficient_scope", scope="${required}"`)
        .send({ error: 'insufficient_scope' })
    }
  }
