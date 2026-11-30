import { DMSans_400Regular, DMSans_500Medium, useFonts } from "@expo-google-fonts/dm-sans";
import { SessionContextProvider } from "@faable/auth-helpers-react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { auth } from "../lib/auth";

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({ DMSans_400Regular, DMSans_500Medium });
  if (!fontsLoaded && !fontError) return null;

  return (
    <SessionContextProvider faableauthClient={auth}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "white" } }} />
      <StatusBar style="dark" />
    </SessionContextProvider>
  );
}
