import { Text } from "react-native";
import { EmptyState, Screen, colors } from "../../components/ui";
import { authClient } from "../../lib/auth-client";
import { t } from "../../lib/i18n";

export default function TodayScreen() {
  const { data } = authClient.useSession();
  return (
    <Screen>
      <Text style={{ fontSize: 28, fontWeight: "800", color: colors.text }}>
        {t.student.hello} {data?.user.name}!
      </Text>
      <EmptyState emoji="🌟" text={t.student.today} />
    </Screen>
  );
}
