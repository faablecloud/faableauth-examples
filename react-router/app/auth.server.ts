import { createFaableAuth, type FaableAuthNext } from "@faable/auth-js/nextjs";

// The `./nextjs` entry of @faable/auth-js is named after Next.js, but its
// server client only speaks Web `Request`/`Response` and cookies: the same
// objects React Router hands to loaders and actions. Nothing here imports Next.

// `react-router dev` and `react-router-serve` do not read `.env` into
// `process.env`; Node can (variables already set in the environment win).
try {
  process.loadEnvFile();
} catch {
  // No .env file: use the real environment.
}

let instance: FaableAuthNext | undefined;

// Created on first use, so `react-router build` does not need the variables.
// Reads FAABLE_AUTH_DOMAIN, FAABLE_AUTH_CLIENT_ID, FAABLE_AUTH_CLIENT_SECRET,
// FAABLE_AUTH_SECRET and FAABLE_AUTH_BASE_URL from the environment.
export function faableAuth(): FaableAuthNext {
  instance ??= createFaableAuth({
    // The routes of this app (see app/routes.ts). The callback, absolute
    // (FAABLE_AUTH_BASE_URL + /callback), is the redirect_uri to register.
    routes: { login: "/login", callback: "/callback", logout: "/logout" },
    // Optional: bind the access token to your API so it accepts it.
    authorizationParams: {
      audience: process.env.FAABLE_AUTH_AUDIENCE || undefined,
    },
  });
  return instance;
}

export const API_URL = process.env.API_URL || "http://localhost:8000";
