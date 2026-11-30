import { useSessionContext } from "@faable/auth-helpers-react";
import { Link, Redirect } from "expo-router";
import { ActivityIndicator, Platform, StyleSheet, View } from "react-native";
import { CustomText } from "../components/custom-text";

// Web: the SDK exchanges the `?code=` on this page while the session provider
// initializes; once it is done, go home. On iOS and Android the redirect is
// caught by the auth session in lib/sign-in.ts, so a deep link that lands
// here just goes home too.
export default function Callback() {
  const { isLoading, error } = useSessionContext();

  if (Platform.OS !== "web") return <Redirect href="/" />;
  if (isLoading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator />
      </View>
    );
  }
  if (error) {
    return (
      <View style={styles.container}>
        <CustomText style={styles.error}>{error.message}</CustomText>
        <Link href="/" style={styles.link}>
          Back
        </Link>
      </View>
    );
  }
  return <Redirect href="/" />;
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center", padding: 40 },
  error: { color: "#b00020", fontSize: 16, textAlign: "center" },
  link: { marginTop: 24, fontFamily: "DMSans_500Medium", fontSize: 16 },
});
