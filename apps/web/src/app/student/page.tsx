import { PageHeader } from "@/components/page-header";
import { Card, EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getMe, serverApi } from "@/lib/session";
import { AssignmentRows } from "./assignment-rows";

/** Hôm nay: the student's assignments that are not finished yet. */
export default async function StudentHome() {
  const [me, { assignments }] = await Promise.all([
    getMe(),
    serverApi().then((api) => api.myAssignments()),
  ]);
  const todo = assignments.filter((a) => a.status === "assigned" || a.status === "in_progress");
  return (
    <>
      <PageHeader title={`${t.student.hello} ${me?.name}!`} intro={t.student.intro} pose="wave" />
      <Card>
        {todo.length === 0 ? (
          <EmptyState text={t.student.today} />
        ) : (
          <>
            <h2 className="text-2xl font-extrabold">{t.learn.tasks}</h2>
            <AssignmentRows assignments={todo} />
          </>
        )}
      </Card>
    </>
  );
}
