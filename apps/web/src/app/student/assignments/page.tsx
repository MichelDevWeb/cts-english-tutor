import { splitAssignments } from "@cts/shared";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Card, EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { AssignmentRows } from "../assignment-rows";

/** Bài tập: what is left to do, and the submitted ones (their result opens from here). */
export default async function StudentAssignments({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const showDone = (await searchParams).done === "1";
  const { assignments } = await (await serverApi()).myAssignments();
  const { first, rest, done } = splitAssignments(assignments);
  const todo = first ? [first, ...rest] : [];
  const shown = showDone ? done : todo;
  return (
    <>
      <PageHeader title={t.nav.assignments} />
      <nav aria-label={t.nav.assignments} className="flex rounded-full bg-slate-200 p-1 sm:w-96">
        {[
          { href: "/student/assignments", label: t.student.todoTab, n: todo.length, on: !showDone },
          {
            href: "/student/assignments?done=1",
            label: t.student.doneTab,
            n: done.length,
            on: showDone,
          },
        ].map((tab) => (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={tab.on ? "page" : undefined}
            className="grid min-h-12 flex-1 place-items-center rounded-full text-lg font-extrabold text-slate-700 aria-[current=page]:bg-white aria-[current=page]:text-primary-dark"
          >
            {tab.label} ({tab.n})
          </Link>
        ))}
      </nav>
      {shown.length === 0 ? (
        <Card play>
          <EmptyState text={showDone ? t.student.noneDone : t.student.assignments} />
        </Card>
      ) : (
        <AssignmentRows assignments={shown} />
      )}
    </>
  );
}
