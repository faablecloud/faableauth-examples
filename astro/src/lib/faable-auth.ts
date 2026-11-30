import { createFaableAuth } from "@faable/auth-js/nextjs";
import {
  FAABLE_AUTH_AUDIENCE,
  FAABLE_AUTH_BASE_URL,
  FAABLE_AUTH_CLIENT_ID,
  FAABLE_AUTH_CLIENT_SECRET,
  FAABLE_AUTH_DOMAIN,
  FAABLE_AUTH_SECRET,
} from "astro:env/server";

// The server client lives under `/nextjs`, but everything this app uses works
// on a web-standard Request/Response: the route handlers, getSession(request)
// and getAccessToken(request). Only `faableAuth.middleware()` and the
// no-argument getSession() import `next/*`, and this app calls neither.
export const faableAuth = createFaableAuth({
  domain: FAABLE_AUTH_DOMAIN,
  clientId: FAABLE_AUTH_CLIENT_ID,
  clientSecret: FAABLE_AUTH_CLIENT_SECRET || undefined,
  secret: FAABLE_AUTH_SECRET,
  baseUrl: FAABLE_AUTH_BASE_URL,
  // Optional: bind the access token to your API so it accepts it.
  authorizationParams: { audience: FAABLE_AUTH_AUDIENCE || undefined },
});
