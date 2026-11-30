import type { APIRoute } from "astro";
import { faableAuth } from "../../lib/faable-auth";

// Mounts GET /auth/login, GET /auth/callback, GET /auth/logout
// and POST /auth/backchannel-logout.
export const GET: APIRoute = ({ request }) => faableAuth.handlers.GET(request);
export const POST: APIRoute = ({ request }) => faableAuth.handlers.POST(request);
