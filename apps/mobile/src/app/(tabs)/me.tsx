import type { Me } from "@cts/shared";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { BigButton, Screen, colors } from "../../components/ui";
import { api } from "../../lib/api";
import { authClient } from "../../lib/auth-client";
import { t } from "../../lib/i18n";

export default function MeScreen() {
  const { data: session } = authClient.useSession();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    // Uses the shared API client, which sends the stored session cookie.
    api.me().then(setMe, () => setMe(null));
  }, []);

  return (
    <Screen>
      <View style={styles.card}>
        <Text style={styles.name}>{me?.name ?? session?.user.name ?? t.loading}</Text>
        {me && (
          <Text style={styles.meta}>
            {t.roles[me.role]}
            {me.username ? ` · ${me.username}` : ""}
          </Text>
        )}
      </View>
      <View style={{ marginTop: "auto" }}>
        <BigButton label={t.signOut} variant="secondary" onPress={() => authClient.signOut()} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#fff", borderRadius: 16, padding: 20, gap: 6 },
  name: { fontSize: 26, fontWeight: "800", color: colors.text },
  meta: { fontSize: 18, color: colors.muted },
});
