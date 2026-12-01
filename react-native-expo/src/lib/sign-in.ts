// iOS and Android: Authorization Code + PKCE in the system browser, run by the SDK.
//
// `auth.signIn({ skipBrowserRedirect: true })` builds the /authorize URL with an
// S256 challenge (made with expo-crypto, see auth.ts) and keeps the verifier in
// AsyncStorage. expo-web-browser opens it and catches the redirect back to the app
// (`faableauthexample://callback?code=...`), and `auth.exchangeCodeForSession()`
// trades the code for a session, which the SDK stores and keeps refreshed.
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { auth } from "./auth";
import { APP_SCHEME } from "./config";

/** `faableauthexample://callback` in a dev or store build, `exp://<host>:8081/--/callback` in Expo Go. */
export const redirectUri = Linking.createURL("callback", { scheme: APP_SCHEME });

export async function signIn(options: { connectionId?: string } = {}): Promise<void> {
  const { data, error } = await auth.signIn({
    redirectTo: redirectUri,
    connection_id: options.connectionId,
    skipBrowserRedirect: true,
  });
  if (error) throw error;
  if (!data?.url) throw new Error("The SDK returned no sign-in URL");

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectUri);
  if (result.type !== "success") return; // cancelled or dismissed

  const { error: exchangeError } = await auth.exchangeCodeForSession(result.url);
  if (exchangeError) throw exchangeError;
}
