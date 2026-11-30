import { defineMiddleware } from "astro:middleware";
import { faableAuth } from "./lib/faable-auth";

const PROTECTED = ["/dashboard"];

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, search } = context.url;

  // The login round-trip manages its own cookies.
  if (pathname.startsWith("/auth/")) return next();

  // Reads and decrypts the session cookie. When the access token is about to
  // expire it is refreshed here, and `setCookie` carries the new session.
  const result = await faableAuth.getAccessToken(context.request);
  context.locals.session = result?.session ?? null;

  const isProtected = PROTECTED.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected && !result) {
    const returnTo = encodeURIComponent(`${pathname}${search}`);
    return context.redirect(`/auth/login?returnTo=${returnTo}`);
  }

  const response = await next();
  for (const cookie of result?.setCookie ?? []) response.headers.append("set-cookie", cookie);
  return response;
});
