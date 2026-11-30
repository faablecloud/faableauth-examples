import { render } from 'remix/middleware/render'
import { createRouter, type RouterContext } from 'remix/router'

import controller from './actions/controller.tsx'
import { loadAuth } from './middleware.ts'
import { routes } from './routes.ts'

// No asset server: every page is server-rendered HTML with plain forms and no
// browser JavaScript, so render() has no client entries to resolve.
export const router = createRouter({
  middleware: [loadAuth, render()],
})

export type AppContext = RouterContext<typeof router>

declare module 'remix' {
  interface RouterTypes {
    context: AppContext
  }
}

router.map(routes, controller)
