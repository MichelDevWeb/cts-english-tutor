import { ApiError, type AssignmentStatus } from "@cts/shared";
import { notFound } from "next/navigation";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge, type Tone } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { AssignForm } from "./assign-form";

const TONE: Record<AssignmentStatus, Tone> = {
  assigned: "neutral",
  in_progress: "accent",
  submitted: "primary",
  graded: "primary",
};

export default async function SetPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const api = await serverApi();
  const [detail, { students }] = await Promise.all([
    api.getQuestionSet(id).catch((err: unknown) => {
      if (err instanceof ApiError && err.status === 404) notFound();
      throw err;
    }),
    api.listStudents(),
  ]);
  const { set, questions, assignments } = detail;
  return (
    <>
      <PageHeader
        title={set.title}
        intro={`${set.questionCount} ${t.sets.questions}`}
        pose="read"
      />
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold">{t.sets.assign}</h2>
        <AssignForm
          setId={set.id}
          students={students}
          assignedIds={assignments.map((a) => a.studentId)}
        />
      </section>
      {assignments.length > 0 && (
        <DataTable head={[t.sets.student, t.sets.dueAt, t.bank.status]}>
          {assignments.map((a) => (
            <tr key={a.id}>
              <td className="font-bold">{a.studentName}</td>
              <td>{a.dueAt ? formatDateTime(a.dueAt) : t.sets.noDue}</td>
              <td>
                <Badge tone={TONE[a.status]}>{t.sets.statuses[a.status]}</Badge>
              </td>
            </tr>
          ))}
        </DataTable>
      )}
      <DataTable head={["#", t.bank.question, t.bank.type]}>
        {questions.map((q, i) => (
          <tr key={q.id}>
            <td className="text-muted">{i + 1}</td>
            <td className="max-w-md whitespace-normal">{q.summary}</td>
            <td>{t.bank.types[q.type]}</td>
          </tr>
        ))}
      </DataTable>
    </>
  );
}
