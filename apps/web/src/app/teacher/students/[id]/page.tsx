import { ApiError, formatScore } from "@cts/shared";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge, Card, EmptyState } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { ScoreCell } from "../../score-cell";

/** One student's assignments with status and score, newest first. */
export default async function StudentResultsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const view = await (await serverApi()).studentResults(id).catch((err: unknown) => {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  });
  return (
    <>
      <PageHeader
        title={`${t.results.studentTitle} ${view.student.name}`}
        intro={`${t.results.average}: ${view.averageTen === null ? t.results.noScore : formatScore(view.averageTen)}`}
      />
      {view.assignments.length === 0 ? (
        <Card>
          <EmptyState text={t.results.noAssignments} />
        </Card>
      ) : (
        <DataTable head={[t.sets.title, t.sets.dueAt, t.bank.status, t.results.score, ""]}>
          {view.assignments.map((a) => (
            <tr key={a.assignmentId}>
              <td className="font-bold">
                <Link href={`/teacher/sets/${a.setId}`} className="hover:underline">
                  {a.title}
                </Link>
              </td>
              <td>{a.dueAt ? formatDateTime(a.dueAt) : t.sets.noDue}</td>
              <td>
                <Badge
                  tone={
                    a.status === "assigned"
                      ? "neutral"
                      : a.status === "in_progress"
                        ? "accent"
                        : "primary"
                  }
                >
                  {t.sets.statuses[a.status]}
                </Badge>
              </td>
              <td>
                <ScoreCell attempt={a.attempt} />
              </td>
              <td>
                {a.attempt?.submittedAt && (
                  <Link
                    href={`/teacher/attempts/${a.attempt.id}`}
                    className="font-bold text-primary-dark hover:underline"
                  >
                    {t.results.view}
                  </Link>
                )}
              </td>
            </tr>
          ))}
        </DataTable>
      )}
    </>
  );
}
