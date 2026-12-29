import { AssignmentList } from "../../components/assignment-list";
import { Screen } from "../../components/ui";
import { t } from "../../lib/i18n";

const all = () => true;

export default function AssignmentsScreen() {
  return (
    <Screen>
      <AssignmentList filter={all} emptyEmoji="📚" emptyText={t.student.assignments} />
    </Screen>
  );
}
