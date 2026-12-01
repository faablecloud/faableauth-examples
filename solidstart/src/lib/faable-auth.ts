import "server-only";
import { redirect } from "@solidjs/router";
import { createFaableAuth } from "@faable/auth-js/server";
import { getRequestEvent } from "solid-js/web";

const baseUrl = () => process.env.FAABLE_AUTH_BASE_URL || "http://localhost:3000";

// The server client lives under `/nextjs`, but everything this app uses works
// on a web-standard Request/Response: the route handlers, getSession(request)
// and getAccessToken(request). Only `faableAuth.middleware()` and the
// no-argument getSession() import `next/*`, and this app calls neither.
//
// Created on first use, so the variables are read when the server runs, not
// when it is built.
let instance: ReturnType<typeof createFaableAuth> | undefined;

export function faableAuth() {
  instance ??= createFaableAuth({
    domain: process.env.FAABLE_AUTH_DOMAIN,
    clientId: process.env.FAABLE_AUTH_CLIENT_ID,
    clientSecret: process.env.FAABLE_AUTH_CLIENT_SECRET || undefined,
    secret: process.env.FAABLE_AUTH_SECRET,
    baseUrl: baseUrl(),
    // Optional: bind the access token to your API so it accepts it.
    authorizationParams: { audience: process.env.FAABLE_AUTH_AUDIENCE || undefined },
  });
  return instance;
}

// The session of the current request, or null. Reads and decrypts the session
// cookie; when the access token is about to expire it is refreshed here, and
// the new cookie is added to the response.
export async function readSession() {
  const event = getRequestEvent()!;
  const result = await faableAuth().getAccessToken(event.request);
  for (const cookie of result?.setCookie ?? []) event.response.headers.append("set-cookie", cookie);
  return result?.session ?? null;
}

// Sends an anonymous visitor to the login and back to `returnTo`. The URL is
// absolute so the router does a full page load instead of a client-side one.
export function loginRedirect(returnTo: string) {
  return redirect(`${baseUrl()}/auth/login?returnTo=${encodeURIComponent(returnTo)}`);
}
