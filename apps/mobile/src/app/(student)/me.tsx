import { StyleSheet, View } from "react-native";
import { LogOut } from "../../components/icons";
import { Mascot } from "../../components/mascot";
import { ThemePicker } from "../../components/pro-ui";
import { Text } from "../../components/text";
import { BigButton, Card, Screen } from "../../components/ui";
import { t } from "../../lib/i18n";
import { useAppSession } from "../../lib/session";
import { useTheme } from "../../lib/theme";

export default function StudentMeScreen() {
  const { me, signOut } = useAppSession();
  const { colors } = useTheme();

  return (
    <Screen title={t.nav.me}>
      <Card style={styles.card}>
        <Mascot pose="wave" size={120} />
        <Text style={[styles.name, { color: colors.ink }]}>{me?.name ?? t.loading}</Text>
        {me && (
          <Text style={[styles.meta, { color: colors.muted }]}>
            {t.roles[me.role]}
            {me.username ? ` · ${me.username}` : ""}
          </Text>
        )}
      </Card>
      <Card>
        <ThemePicker />
      </Card>
      <View style={{ marginTop: "auto" }}>
        <BigButton
          label={t.signOut}
          variant="secondary"
          icon={LogOut}
          onPress={() => void signOut()}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: "center", gap: 4, padding: 20 },
  name: { fontSize: 24, fontWeight: "800", textAlign: "center" },
  meta: { fontSize: 17 },
});
