import { faableAuth } from "@/lib/faable-auth";

// Mounts GET /auth/login, GET /auth/callback, GET /auth/logout
// and POST /auth/backchannel-logout.
export const { GET, POST } = faableAuth.handlers;
