import { faableAuth } from "~/auth.server";
import type { Route } from "./+types/callback";

// GET /callback?code&state: checks state, exchanges the code (with the PKCE
// verifier) at /oauth/token, verifies the id_token against the tenant JWKS,
// sets the encrypted `faable_session` cookie and redirects to `returnTo`.
export function loader({ request }: Route.LoaderArgs) {
  return faableAuth().handleCallback(request);
}
