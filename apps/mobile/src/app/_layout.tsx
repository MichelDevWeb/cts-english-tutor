import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, View } from "react-native";
import { fonts } from "../components/text";
import { colors } from "../components/ui";
import { authClient } from "../lib/auth-client";

/** Root: show the sign-in screen until there is a session, then the tabs. */
export default function RootLayout() {
  const { data: session, isPending } = authClient.useSession();

  // On an error the system font is used: text matters more than the font.
  const [fontsLoaded, fontError] = useFonts(fonts);

  if (isPending || (!fontsLoaded && !fontError)) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="assignment/[id]" />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </>
  );
}
