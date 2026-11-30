import { faableAuth } from "~/auth.server";
import type { Route } from "./+types/login";

// GET /login?returnTo=/dashboard: stores state, nonce and the PKCE verifier in
// an encrypted HttpOnly cookie and redirects to https://<domain>/authorize.
export function loader({ request }: Route.LoaderArgs) {
  return faableAuth().handleLogin(request);
}
