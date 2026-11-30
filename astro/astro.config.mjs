// @ts-check
import { defineConfig, envField } from "astro/config";
import node from "@astrojs/node";

export default defineConfig({
  // Every page is rendered on the server, per request: the session is read
  // from the cookie before any HTML is sent.
  output: "server",
  adapter: node({ mode: "standalone" }),
  env: {
    // Typed, server-only configuration (astro:env/server). None of these
    // reach the browser.
    schema: {
      FAABLE_AUTH_DOMAIN: envField.string({ context: "server", access: "secret" }),
      FAABLE_AUTH_CLIENT_ID: envField.string({ context: "server", access: "secret" }),
      FAABLE_AUTH_CLIENT_SECRET: envField.string({ context: "server", access: "secret", optional: true }),
      FAABLE_AUTH_SECRET: envField.string({ context: "server", access: "secret", min: 32 }),
      FAABLE_AUTH_BASE_URL: envField.string({ context: "server", access: "secret", default: "http://localhost:4321" }),
      FAABLE_AUTH_AUDIENCE: envField.string({ context: "server", access: "secret", optional: true }),
      API_URL: envField.string({ context: "server", access: "secret", default: "http://localhost:8000" }),
    },
  },
});
