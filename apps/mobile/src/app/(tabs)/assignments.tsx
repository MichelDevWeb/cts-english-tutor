import { EmptyState, Screen } from "../../components/ui";
import { t } from "../../lib/i18n";

export default function AssignmentsScreen() {
  return (
    <Screen>
      <EmptyState emoji="📚" text={t.student.assignments} />
    </Screen>
  );
}
