// Web: the SDK runs Authorization Code + PKCE itself. It redirects to
// /authorize, and on /callback it exchanges the code for a session.
import { auth } from "./auth";

export const redirectUri =
  typeof window === "undefined" ? "" : `${window.location.origin}/callback`;

export async function signIn(options: { connectionId?: string } = {}): Promise<void> {
  const { error } = await auth.signIn({
    redirectTo: redirectUri,
    connection_id: options.connectionId,
  });
  // On success the page navigates away and this promise never resolves.
  if (error) throw error;
}
