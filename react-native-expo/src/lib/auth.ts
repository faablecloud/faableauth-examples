import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Crypto from "expo-crypto";
import { createClient } from "@faable/auth-js";
import { AppState, Platform } from "react-native";
import { config } from "./config";

const native = Platform.OS !== "web";

// One client for the whole app. On iOS and Android the session lives in
// AsyncStorage, and PKCE uses expo-crypto (Hermes has no crypto.subtle); on
// web the SDK's defaults (localStorage and WebCrypto) are used.
export const auth = createClient({
  domain: config.issuer || "https://not-configured.invalid",
  clientId: config.clientId || "not-configured",
  audience: config.audience,
  storage: native ? AsyncStorage : undefined,
  crypto: native ? { getRandomValues: Crypto.getRandomValues, digest: Crypto.digest } : undefined,
});

// Outside a browser the SDK refreshes the token on a timer. JS timers are
// paused while the app is in the background, so stop it there and restart it
// (which also runs a check right away) when the app comes back.
if (native) {
  AppState.addEventListener("change", (state) => {
    if (state === "active") auth.startAutoRefresh();
    else auth.stopAutoRefresh();
  });
}

/** Calls `${API_URL}/api/private` with the access token and returns what it answered. */
export async function callApi(): Promise<string> {
  const { data } = await auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error("Not signed in");

  const res = await fetch(`${config.apiUrl}/api/private`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = JSON.parse(text);
  } catch {
    // not JSON, show it as text
  }
  return `${res.status} ${res.statusText}\n${JSON.stringify(body, null, 2)}`;
}

export const signOut = () => auth.signOut();
