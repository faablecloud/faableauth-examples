// Faable Auth settings for this app. None of these values is a secret: a
// browser app is a public client (Authorization Code + PKCE, no client secret).
export const environment = {
  /** Tenant domain, with or without https:// (e.g. acme.auth.faable.link). */
  FAABLE_AUTH_DOMAIN: 'your-tenant.auth.faable.link',
  /** Client id of your Single Page Application client. */
  FAABLE_AUTH_CLIENT_ID: 'your-client-id',
  /** Optional: identifier of your API, so the access token is issued for it. */
  FAABLE_AUTH_AUDIENCE: 'https://api.example.com' as string | undefined,
  /** Base URL of the API to call. The interceptor attaches the token only to this origin. */
  API_URL: 'http://localhost:8000',
};
