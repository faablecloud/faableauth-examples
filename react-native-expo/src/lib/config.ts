// Read once from EXPO_PUBLIC_* variables. Expo inlines them at build time,
// so each one must be referenced as `process.env.EXPO_PUBLIC_NAME` literally.

/** `acme.auth.faable.link` -> `https://acme.auth.faable.link`; URLs with a protocol stay as they are. */
const normalizeDomain = (value: string) => {
  const trimmed = value.trim().replace(/\/+$/, "");
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
};

const domain = process.env.EXPO_PUBLIC_FAABLE_AUTH_DOMAIN ?? "";
const clientId = process.env.EXPO_PUBLIC_FAABLE_AUTH_CLIENT_ID ?? "";

export const config = {
  /** Tenant URL, also the token issuer: no trailing slash. */
  issuer: domain ? normalizeDomain(domain) : "",
  clientId,
  /** Optional: skip the hosted login and go straight to one connection. */
  connectionId: process.env.EXPO_PUBLIC_FAABLE_AUTH_CONNECTION_ID || undefined,
  /** Optional: the API identifier, so the access token is accepted by the API examples. */
  audience: process.env.EXPO_PUBLIC_FAABLE_AUTH_AUDIENCE || undefined,
  apiUrl: (process.env.EXPO_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, ""),
};

export const isConfigured = Boolean(config.issuer && config.clientId);

/** The custom URL scheme from app.json. Native redirects come back to `<scheme>://callback`. */
export const APP_SCHEME = "faableauthexample";
