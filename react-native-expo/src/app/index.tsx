import { useSessionContext } from "@faable/auth-helpers-react";
import { Image } from "expo-image";
import { useState } from "react";
import { Platform, Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { CustomText } from "../components/custom-text";
import { GoogleIcon } from "../components/google-icon";
import { useAnimatedMount } from "../components/use-animated-mount";
import { callApi, signOut } from "../lib/auth";
import { config, isConfigured } from "../lib/config";
import { redirectUri, signIn } from "../lib/sign-in";

export default function Home() {
  const { session, isLoading, error: sessionError } = useSessionContext();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [apiResult, setApiResult] = useState<string | null>(null);

  const logoStyle = useAnimatedMount(200);
  const mainStyle = useAnimatedMount(500);
  const actionsStyle = useAnimatedMount(800);

  const run = (action: () => Promise<unknown>) => async () => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const onCallApi = run(async () => {
    setApiResult(null);
    try {
      setApiResult(await callApi());
    } catch (e) {
      // A network error (API not running, wrong API_URL) lands here.
      setApiResult(`Request failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  });

  const onSignOut = run(async () => {
    setApiResult(null);
    await signOut();
  });

  // On iOS and Android the provider's initialization error is not about the
  // user's session, so only the web (where it reports a failed callback) shows it.
  const shownError = error ?? (Platform.OS === "web" ? sessionError?.message : null);

  if (isLoading) return null;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container}>
        {!session ? (
          <>
            <Animated.View style={[styles.center, logoStyle]}>
              <Image source={require("../../assets/faable-logo.png")} style={styles.logo} />
              <CustomText style={styles.title}>Faable Auth + Expo</CustomText>
            </Animated.View>

            <Animated.View style={[styles.full, mainStyle]}>
              {!isConfigured ? (
                <CustomText style={styles.error}>
                  Set EXPO_PUBLIC_FAABLE_AUTH_DOMAIN and EXPO_PUBLIC_FAABLE_AUTH_CLIENT_ID in .env
                  and restart Expo.
                </CustomText>
              ) : (
                <>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busy}
                    onPress={run(() => signIn())}
                    style={styles.button}
                  >
                    <CustomText style={styles.buttonText}>Sign in</CustomText>
                  </Pressable>
                  {config.connectionId && (
                    <Pressable
                      accessibilityRole="button"
                      disabled={busy}
                      onPress={run(() => signIn({ connectionId: config.connectionId }))}
                      style={[styles.button, styles.secondButton]}
                    >
                      <View style={styles.icon}>
                        <GoogleIcon />
                      </View>
                      <CustomText style={[styles.buttonText, styles.iconButtonText]}>
                        Continue with Google
                      </CustomText>
                    </Pressable>
                  )}
                  {__DEV__ && (
                    <CustomText style={styles.hint} selectable>
                      Redirect URI: {redirectUri}
                    </CustomText>
                  )}
                </>
              )}
            </Animated.View>
          </>
        ) : (
          <>
            <Animated.View style={[styles.center, logoStyle]}>
              {session.user.picture ? (
                <Image source={session.user.picture} style={styles.avatar} />
              ) : null}
              <CustomText style={styles.name}>
                Hi {session.user.name?.split(" ")[0] ?? "there"}!
              </CustomText>
              <CustomText style={styles.email}>{session.user.email}</CustomText>
            </Animated.View>

            <Animated.View style={[styles.full, actionsStyle]}>
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={onCallApi}
                style={styles.button}
              >
                <CustomText style={styles.buttonText}>Call API</CustomText>
              </Pressable>
              {apiResult && (
                <CustomText style={styles.result} selectable>
                  GET {config.apiUrl}/api/private{"\n"}
                  {apiResult}
                </CustomText>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={busy}
                onPress={onSignOut}
                style={[styles.button, styles.outlineButton]}
              >
                <CustomText style={[styles.buttonText, styles.outlineText]}>Sign out</CustomText>
              </Pressable>
            </Animated.View>
          </>
        )}

        {shownError ? <CustomText style={styles.error}>{shownError}</CustomText> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "white" },
  container: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 40,
    paddingVertical: 48,
    gap: 48,
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  center: { alignItems: "center", gap: 8 },
  full: { width: "100%", gap: 16 },
  logo: { width: 70, height: 70 },
  title: { color: "#1a1a1a", fontFamily: "DMSans_500Medium", fontSize: 22, marginTop: 16 },
  avatar: { width: 120, height: 120, borderRadius: 9999 },
  name: { color: "black", fontFamily: "DMSans_500Medium", fontSize: 42 },
  email: { color: "#888888", fontSize: 18 },
  button: {
    width: "100%",
    height: 50,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#1a1a1a",
    padding: 4,
    borderRadius: 9999,
  },
  secondButton: { justifyContent: "flex-start" },
  buttonText: { color: "white" },
  iconButtonText: { flex: 1, textAlign: "center", marginRight: 42 },
  icon: {
    width: 42,
    height: 42,
    backgroundColor: "white",
    borderRadius: 9999,
    justifyContent: "center",
    alignItems: "center",
  },
  outlineButton: { backgroundColor: "white", borderWidth: 1, borderColor: "#1a1a1a" },
  outlineText: { color: "#1a1a1a" },
  result: {
    color: "#1a1a1a",
    backgroundColor: "#f4f4f5",
    borderRadius: 12,
    padding: 16,
    fontSize: 13,
    fontFamily: Platform.select({ ios: "Menlo", android: "monospace", default: "monospace" }),
  },
  hint: { color: "#888888", fontSize: 12, textAlign: "center" },
  error: { color: "#b00020", fontSize: 16, textAlign: "center" },
});
