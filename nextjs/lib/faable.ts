import { createClient } from "@faable/auth-js";

const domain = process.env.NEXT_PUBLIC_FAABLE_AUTH_DOMAIN;
const clientId = process.env.NEXT_PUBLIC_FAABLE_AUTH_CLIENT_ID;

if (!domain || !clientId) {
  throw new Error(
    "Set NEXT_PUBLIC_FAABLE_AUTH_DOMAIN and NEXT_PUBLIC_FAABLE_AUTH_CLIENT_ID in .env.local (see .env.example)",
  );
}

// One client for the whole app. `domain` may include the protocol or not.
export const faableauth = createClient({
  domain,
  clientId,
  // Optional: bind access tokens to your API so it accepts them.
  audience: process.env.NEXT_PUBLIC_FAABLE_AUTH_AUDIENCE || undefined,
});

export const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
