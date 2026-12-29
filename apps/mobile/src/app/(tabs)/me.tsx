import type { Me } from "@cts/shared";
import { LogOut } from "../../components/icons";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Mascot } from "../../components/mascot";
import { Text } from "../../components/text";
import { BigButton, Card, colors, Screen } from "../../components/ui";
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
    <Screen title={t.nav.me}>
      <Card style={styles.card}>
        <Mascot pose="wave" size={120} />
        <Text style={styles.name}>{me?.name ?? session?.user.name ?? t.loading}</Text>
        {me && (
          <Text style={styles.meta}>
            {t.roles[me.role]}
            {me.username ? ` · ${me.username}` : ""}
          </Text>
        )}
      </Card>
      <View style={{ marginTop: "auto" }}>
        <BigButton
          label={t.signOut}
          variant="secondary"
          icon={LogOut}
          onPress={() => void authClient.signOut()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: "center", gap: 4, padding: 20 },
  name: { fontSize: 24, fontWeight: "800", color: colors.ink, textAlign: "center" },
  meta: { fontSize: 17, color: colors.muted },
});
