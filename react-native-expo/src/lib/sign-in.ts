// iOS and Android: Authorization Code + PKCE in the system browser.
//
// expo-auth-session opens /authorize with a PKCE challenge and catches the
// redirect back to the app (`faableauthexample://callback?code=...`). The code
// is exchanged for tokens at /oauth/token, and the tokens are handed to the
// Faable client with `setSession`, which stores them and keeps them refreshed.
// (Outside a browser `@faable/auth-js` does not run the PKCE round trip
// itself, so the app does it.)
import * as AuthSession from "expo-auth-session";
import { auth } from "./auth";
import { APP_SCHEME, config } from "./config";

/** `faableauthexample://callback` in a dev or store build, `exp://<host>:8081/--/callback` in Expo Go. */
export const redirectUri = AuthSession.makeRedirectUri({ scheme: APP_SCHEME, path: "callback" });

const discovery: AuthSession.DiscoveryDocument = {
  authorizationEndpoint: `${config.issuer}/authorize`,
  tokenEndpoint: `${config.issuer}/oauth/token`,
};

export async function signIn(options: { connectionId?: string } = {}): Promise<void> {
  const extraParams: Record<string, string> = {};
  if (config.audience) extraParams.audience = config.audience;
  if (options.connectionId) extraParams.connection_id = options.connectionId;

  const request = new AuthSession.AuthRequest({
    clientId: config.clientId,
    redirectUri,
    responseType: AuthSession.ResponseType.Code,
    scopes: ["openid", "profile", "email"],
    usePKCE: true, // S256 code challenge
    extraParams,
  });

  const result = await request.promptAsync(discovery);
  if (result.type === "cancel" || result.type === "dismiss") return;
  if (result.type === "error") {
    throw new Error(result.params.error_description || result.params.error || "Sign-in failed");
  }
  if (result.type !== "success") throw new Error(`Sign-in ended with "${result.type}"`);

  const tokens = await AuthSession.exchangeCodeAsync(
    {
      clientId: config.clientId,
      code: result.params.code,
      redirectUri,
      extraParams: {
        code_verifier: request.codeVerifier!,
        ...(config.audience ? { audience: config.audience } : {}),
      },
    },
    discovery,
  );
  if (!tokens.refreshToken) throw new Error("The token response has no refresh_token");

  const { error } = await auth.setSession({
    access_token: tokens.accessToken,
    refresh_token: tokens.refreshToken,
  });
  if (error) throw error;
}
