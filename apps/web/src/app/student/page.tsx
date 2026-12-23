import { isOverdue } from "@cts/shared";
import { PageHeader } from "@/components/page-header";
import { Badge, Card, EmptyState } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { getMe, serverApi } from "@/lib/session";

/** Hôm nay: the student's assignments that are not finished yet, then the finished ones. */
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
            <ul className="mt-3 divide-y divide-line text-lg">
              {todo.map((a) => (
                <li key={a.id} className="flex flex-wrap items-center gap-4 py-4">
                  <span className="min-w-40 flex-1">
                    <span className="block font-extrabold">{a.title}</span>
                    <span className="text-base text-muted">
                      {a.questionCount} {t.learn.questionsCount}
                      {a.dueAt && ` · ${t.learn.due} ${formatDateTime(a.dueAt)}`}
                    </span>
                  </span>
                  {isOverdue(a.dueAt) ? (
                    <Badge tone="danger">{t.learn.overdue}</Badge>
                  ) : (
                    <Badge tone={a.status === "in_progress" ? "accent" : "neutral"}>
                      {t.sets.statuses[a.status]}
                    </Badge>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  );
}
