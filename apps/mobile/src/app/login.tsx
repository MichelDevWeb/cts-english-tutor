import { signInPath } from "@cts/shared";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Mascot } from "../components/mascot";
import { FadeInItem } from "../components/motion";
import { ServerField } from "../components/server-field";
import { Text, TextInput } from "../components/text";
import { BigButton } from "../components/ui";
import { authClient } from "../lib/auth-client";
import { TEST_BUILD } from "../lib/config";
import { haptics } from "../lib/haptics";
import { t } from "../lib/i18n";
import { useTheme } from "../lib/theme";

const withDetail = (text: string, detail: string) => (TEST_BUILD ? `${text}\n(${detail})` : text);

export default function LoginScreen() {
  const { colors, surface } = useTheme();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError(null);
    setLoading(true);
    try {
      const target = signInPath(identifier);
      const res = target.path.endsWith("email")
        ? await authClient.signIn.email({ email: identifier.trim().toLowerCase(), password })
        : await authClient.signIn.username({ username: identifier.trim().toLowerCase(), password });
      if (res.error) {
        haptics.error();
        const { status, statusText, message } = res.error;
        const wrong = status >= 400 && status < 500 && status !== 403 && status !== 429;
        setError(
          wrong
            ? t.signIn.failed
            : withDetail(t.signIn.networkError, `${status} ${message ?? statusText}`),
        );
      } else {
        haptics.success();
      }
    } catch (err) {
      haptics.error();
      setError(withDetail(t.signIn.networkError, err instanceof Error ? err.message : String(err)));
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.canvas }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <FadeInItem index={0} style={{ alignItems: "center", gap: 4 }}>
            <Mascot pose="wave" size={136} />
            <Text style={[styles.brand, { color: colors.primary }]}>{t.appName}</Text>
            <Text style={[styles.title, { color: colors.ink }]}>{t.signIn.title}</Text>
          </FadeInItem>
          <FadeInItem index={1} style={{ gap: 14 }}>
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t.signIn.identifier}</Text>
              <TextInput
                value={identifier}
                onChangeText={setIdentifier}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="username"
                placeholder="email@truong.vn · ten.hocsinh"
                style={[
                  styles.input,
                  {
                    backgroundColor: surface.inputBg,
                    borderColor: colors.line,
                    color: colors.ink,
                  },
                ]}
                accessibilityLabel={t.signIn.identifier}
              />
            </View>
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.ink }]}>{t.signIn.password}</Text>
              <TextInput
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="current-password"
                style={[
                  styles.input,
                  {
                    backgroundColor: surface.inputBg,
                    borderColor: colors.line,
                    color: colors.ink,
                  },
                ]}
                accessibilityLabel={t.signIn.password}
                onSubmitEditing={submit}
              />
            </View>
            {error && (
              <Text style={[styles.error, { color: colors.danger }]} accessibilityRole="alert">
                {error}
              </Text>
            )}
            <BigButton
              label={loading ? t.signIn.submitting : t.signIn.submit}
              onPress={submit}
              loading={loading}
            />
          </FadeInItem>
          {TEST_BUILD && <ServerField />}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 24,
    gap: 18,
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  brand: { fontSize: 18, fontWeight: "700" },
  title: { fontSize: 28, fontWeight: "800" },
  field: { gap: 6 },
  label: { fontSize: 16, fontWeight: "700" },
  input: {
    minHeight: 56,
    borderWidth: 2,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 19,
  },
  error: { fontSize: 16, fontWeight: "700" },
});
