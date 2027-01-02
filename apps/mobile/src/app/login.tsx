import { signInPath } from "@cts/shared";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Mascot } from "../components/mascot";
import { ServerField } from "../components/server-field";
import { Text, TextInput } from "../components/text";
import { BigButton, colors } from "../components/ui";
import { authClient } from "../lib/auth-client";
import { API_URL, TEST_BUILD } from "../lib/config";
import { t } from "../lib/i18n";

/** Test builds also say which server was called and what went wrong. */
const withDetail = (message: string, detail: string) =>
  TEST_BUILD ? `${message}\n${API_URL}: ${detail}` : message;

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true);
    setError(null);
    try {
      const { path, body } = signInPath(identifier);
      const creds = body(password);
      const res =
        path === "/sign-in/email"
          ? await authClient.signIn.email({ email: creds.email!, password })
          : await authClient.signIn.username({ username: creds.username!, password });
      if (res.error) {
        const { status, message, statusText } = res.error;
        // 4xx other than a refused origin or too many tries is a wrong name or password.
        const wrong = status >= 400 && status < 500 && status !== 403 && status !== 429;
        setError(
          wrong
            ? t.signIn.failed
            : withDetail(t.signIn.networkError, `${status} ${message ?? statusText}`),
        );
      }
      // On success the session updates and the root layout switches to the tabs.
    } catch (err) {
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
          <View style={{ alignItems: "center" }}>
            <Mascot pose="wave" size={140} />
            <Text style={styles.brand}>{t.appName}</Text>
            <Text style={styles.title}>{t.signIn.title}</Text>
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>{t.signIn.identifier}</Text>
            <TextInput
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              style={styles.input}
              accessibilityLabel={t.signIn.identifier}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.label}>{t.signIn.password}</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
              style={styles.input}
              accessibilityLabel={t.signIn.password}
              onSubmitEditing={submit}
            />
          </View>
          {error && (
            <Text style={styles.error} accessibilityRole="alert">
              {error}
            </Text>
          )}
          <BigButton
            label={loading ? t.signIn.submitting : t.signIn.submit}
            onPress={submit}
            loading={loading}
          />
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
    gap: 16,
    width: "100%",
    maxWidth: 480,
    alignSelf: "center",
  },
  brand: { fontSize: 18, fontWeight: "700", color: colors.primary },
  title: { fontSize: 28, fontWeight: "800", color: colors.ink },
  field: { gap: 6 },
  label: { fontSize: 16, fontWeight: "700", color: colors.ink },
  input: {
    minHeight: 56,
    borderWidth: 2,
    borderColor: colors.line,
    borderRadius: 16,
    paddingHorizontal: 16,
    fontSize: 20,
    backgroundColor: "#fff",
    color: colors.ink,
  },
  error: { color: colors.danger, fontSize: 16 },
});
