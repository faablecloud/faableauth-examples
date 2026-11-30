import { faableAuth } from "~/auth.server";
import type { Route } from "./+types/logout";

// POST /logout: clears the session cookie and sends the browser through the
// tenant's /logout, which ends the SSO session and comes back to `/`.
export function action({ request }: Route.ActionArgs) {
  return faableAuth().handleLogout(request);
}
