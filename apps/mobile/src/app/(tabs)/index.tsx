import type { MyAssignmentView } from "@cts/shared";
import { Text } from "react-native";
import { AssignmentList } from "../../components/assignment-list";
import { Screen, colors } from "../../components/ui";
import { authClient } from "../../lib/auth-client";
import { t } from "../../lib/i18n";

const notDone = (a: MyAssignmentView) => a.status === "assigned" || a.status === "in_progress";

export default function TodayScreen() {
  const { data } = authClient.useSession();
  return (
    <Screen>
      <Text style={{ fontSize: 28, fontWeight: "800", color: colors.text, marginBottom: 16 }}>
        {t.student.hello} {data?.user.name}!
      </Text>
      <AssignmentList filter={notDone} emptyEmoji="🌟" emptyText={t.student.today} />
    </Screen>
  );
}
