import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { buttonClass, Card, EmptyState } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";

export default async function SetsPage() {
  const { sets } = await (await serverApi()).listQuestionSets();
  return (
    <>
      <PageHeader title={t.sets.title} intro={t.sets.intro} pose="wink">
        <Link href="/teacher/questions" className={buttonClass()}>
          {t.nav.questionBank}
        </Link>
      </PageHeader>
      {sets.length === 0 ? (
        <Card>
          <EmptyState text={t.sets.empty} />
        </Card>
      ) : (
        <DataTable
          head={[t.bank.setTitle, t.sets.questions, t.sets.assigned, t.documents.uploadedAt, ""]}
        >
          {sets.map((s) => (
            <tr key={s.id}>
              <td className="font-bold">{s.title}</td>
              <td>{s.questionCount}</td>
              <td>{s.assignedCount}</td>
              <td className="text-muted">{formatDateTime(s.createdAt)}</td>
              <td>
                <Link href={`/teacher/sets/${s.id}`} className={buttonClass("secondary")}>
                  {t.sets.open}
                </Link>
              </td>
            </tr>
          ))}
        </DataTable>
      )}
    </>
  );
}
