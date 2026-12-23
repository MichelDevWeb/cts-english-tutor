import { PageHeader } from "@/components/page-header";
import { Card, EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { AssignmentRows } from "../assignment-rows";

/** Bài tập: every assignment, finished ones included (their result opens from here). */
export default async function StudentAssignments() {
  const { assignments } = await (await serverApi()).myAssignments();
  return (
    <>
      <PageHeader title={t.nav.assignments} intro={t.student.intro} pose="read" />
      <Card>
        {assignments.length === 0 ? (
          <EmptyState text={t.student.assignments} />
        ) : (
          <AssignmentRows assignments={assignments} />
        )}
      </Card>
    </>
  );
}
