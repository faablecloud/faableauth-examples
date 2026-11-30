// The auth client uses window and localStorage, so the app runs as a
// client-side SPA. Without SSR, `createClient` only ever runs in the browser.
export const ssr = false;
