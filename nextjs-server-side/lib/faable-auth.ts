import { createFaableAuth } from "@faable/auth-js/nextjs";

// Reads FAABLE_AUTH_DOMAIN, FAABLE_AUTH_CLIENT_ID, FAABLE_AUTH_CLIENT_SECRET,
// FAABLE_AUTH_SECRET and FAABLE_AUTH_BASE_URL from the environment.
export const faableAuth = createFaableAuth({
  // Optional: bind the access token to your API so it accepts it.
  authorizationParams: {
    audience: process.env.FAABLE_AUTH_AUDIENCE || undefined,
  },
});
