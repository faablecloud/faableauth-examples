import type { NextRequest } from "next/server";
import { faableAuth } from "@/lib/faable-auth";

// Next.js 16 calls this file `proxy.ts` (it was `middleware.ts` before).
// Keeps the session fresh on every request and sends anonymous visitors of
// /dashboard to /auth/login?returnTo=/dashboard.
export const proxy = (req: NextRequest) =>
  faableAuth.middleware(req, {
    protect: (req) => new URL(req.url).pathname.startsWith("/dashboard"),
  });

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
