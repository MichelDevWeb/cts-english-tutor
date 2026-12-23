import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { buttonClass, Card, EmptyState } from "@/components/ui";
import { t } from "@/lib/i18n";
import { getMe, serverApi } from "@/lib/session";

export default async function TeacherHome() {
  const api = await serverApi();
  const [me, { students }, results] = await Promise.all([
    getMe(),
    api.listStudents(),
    api.classResults(),
  ]);
  const progress = new Map(results.students.map((r) => [r.studentId, r]));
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
          <DataTable
            head={[
              t.roles.student,
              t.teacher.username,
              t.teacher.grade,
              t.results.assigned,
              t.results.submitted,
              t.results.average,
            ]}
          >
            {students.map((s) => {
              const p = progress.get(s.id);
              return (
                <tr key={s.id}>
                  <td className="font-bold">
                    <Link href={`/teacher/students/${s.id}`} className="hover:underline">
                      {s.name}
                    </Link>
                  </td>
                  <td className="font-mono">{s.username}</td>
                  <td>{s.gradeId.replace("grade:", "")}</td>
                  <td>{p?.assigned ?? 0}</td>
                  <td>{p?.submitted ?? 0}</td>
                  <td className="font-extrabold">{p?.averageTen ?? t.results.noScore}</td>
                </tr>
              );
            })}
          </DataTable>
        )}
      </section>
    </>
  );
}
