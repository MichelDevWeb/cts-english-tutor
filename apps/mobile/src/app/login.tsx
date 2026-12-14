import { signInPath } from "@cts/shared";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { BigButton, colors } from "../components/ui";
import { authClient } from "../lib/auth-client";
import { t } from "../lib/i18n";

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
      if (res.error) setError(t.signIn.failed);
      // On success the session updates and the root layout switches to the tabs.
    } catch {
      setError(t.signIn.networkError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.bg }}>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Text style={styles.brand}>{t.appName}</Text>
        <Text style={styles.title}>{t.signIn.title}</Text>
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
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 24, gap: 16 },
  brand: { fontSize: 18, fontWeight: "700", color: colors.primary },
  title: { fontSize: 32, fontWeight: "800", color: colors.text, marginBottom: 8 },
  field: { gap: 6 },
  label: { fontSize: 16, color: colors.text },
  input: {
    minHeight: 56,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 20,
    backgroundColor: "#fff",
    color: colors.text,
  },
  error: { color: colors.danger, fontSize: 16 },
});
