import { EmptyState, Screen } from "../../components/ui";
import { t } from "../../lib/i18n";

export default function StudentReviewScreen() {
  return (
    <Screen title={t.nav.review}>
      <EmptyState pose="read" text={t.student.review} />
    </Screen>
  );
}
