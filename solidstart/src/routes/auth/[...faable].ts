import type { APIEvent } from "@solidjs/start/server";
import { faableAuth } from "~/lib/faable-auth";

// Mounts GET /auth/login, GET /auth/callback, GET /auth/logout
// and POST /auth/backchannel-logout.
export const GET = ({ request }: APIEvent) => faableAuth().handlers.GET(request);
export const POST = ({ request }: APIEvent) => faableAuth().handlers.POST(request);
