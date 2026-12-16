import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { buttonClass, Card, EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getMe, serverApi } from "@/lib/session";

export default async function TeacherHome() {
  const [me, { students }] = await Promise.all([
    getMe(),
    serverApi().then((api) => api.listStudents()),
  ]);
  return (
    <>
      <PageHeader title={`${t.teacher.welcome}, ${me?.name}`} intro={t.teacher.intro} pose="wave">
        <Link href="/teacher/documents" className={buttonClass()}>
          {t.teacher.openDocuments}
        </Link>
      </PageHeader>
      <section className="space-y-3">
        <h2 className="text-xl font-extrabold">{t.teacher.studentsTitle}</h2>
        {students.length === 0 ? (
          <Card>
            <EmptyState text={t.teacher.noStudents} />
          </Card>
        ) : (
          <DataTable head={[t.roles.student, t.teacher.username, t.teacher.grade]}>
            {students.map((s) => (
              <tr key={s.id}>
                <td className="font-bold">{s.name}</td>
                <td className="font-mono">{s.username}</td>
                <td>{s.gradeId.replace("grade:", "")}</td>
              </tr>
            ))}
          </DataTable>
        )}
      </section>
    </>
  );
}
