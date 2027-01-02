import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import { ActivityIndicator, Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ToastProvider } from "../components/motion";
import { fonts } from "../components/text";
import { AppSessionProvider, useAppSession } from "../lib/session";
import { ThemeProvider, useTheme } from "../lib/theme";

function RootNavigator() {
  const { hasSession, sessionPending, meLoading, me, workspace } = useAppSession();
  const { colors } = useTheme();
  const [fontsLoaded, fontError] = useFonts(fonts);

  if (
    sessionPending ||
    (!fontsLoaded && !fontError) ||
    (hasSession && meLoading && !me)
  ) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.canvas,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
        animation: Platform.OS === "android" ? "slide_from_right" : "ios_from_right",
      }}
    >
      <Stack.Protected guard={!hasSession}>
        <Stack.Screen name="login" options={{ animation: "fade" }} />
        <Stack.Screen name="register-teacher" />
      </Stack.Protected>

      <Stack.Protected guard={hasSession && workspace === "teacher-pending"}>
        <Stack.Screen name="teacher-pending" options={{ animation: "fade" }} />
      </Stack.Protected>

      <Stack.Protected guard={hasSession && workspace === "student"}>
        <Stack.Screen name="(student)" options={{ animation: "fade" }} />
        <Stack.Screen name="assignment/[id]" />
      </Stack.Protected>

      <Stack.Protected guard={hasSession && workspace === "teacher"}>
        <Stack.Screen name="(teacher)" options={{ animation: "fade" }} />
        <Stack.Screen name="teacher/grading" />
        <Stack.Screen name="teacher/attempt/[id]" />
        <Stack.Screen name="teacher/student/[id]" />
        <Stack.Screen name="teacher/document/[id]" />
        <Stack.Screen name="teacher/document/upload" />
        <Stack.Screen name="teacher/set/[id]" />
        <Stack.Screen name="teacher/set/new" />
        <Stack.Screen name="teacher/jobs" />
        <Stack.Screen name="teacher/profile" />
        <Stack.Screen name="admin/curriculum" />
      </Stack.Protected>

      <Stack.Protected guard={hasSession && workspace === "admin"}>
        <Stack.Screen name="(admin)" options={{ animation: "fade" }} />
        <Stack.Screen name="admin/curriculum" />
        <Stack.Screen name="teacher/jobs" />
        <Stack.Screen name="teacher/student/[id]" />
        <Stack.Screen name="teacher/attempt/[id]" />
      </Stack.Protected>
    </Stack>
  );
}

/** Root: gestures, dark-mode theme, floating toasts, session/role router. */
export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <ToastProvider>
            <AppSessionProvider>
              <RootNavigator />
            </AppSessionProvider>
          </ToastProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
