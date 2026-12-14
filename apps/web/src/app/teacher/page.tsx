import { t } from "@/lib/i18n";
import { getMe, serverApi } from "@/lib/session";

export default async function TeacherHome() {
  const [me, { students }] = await Promise.all([
    getMe(),
    serverApi().then((api) => api.listStudents()),
  ]);
  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold">
        {t.teacher.welcome}, {me?.name}
      </h1>
      <h2 className="mt-8 text-lg font-semibold">{t.teacher.studentsTitle}</h2>
      {students.length === 0 ? (
        <p className="mt-2 text-slate-500">{t.teacher.noStudents}</p>
      ) : (
        <table className="mt-3 w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-2">{t.roles.student}</th>
              <th className="py-2">{t.teacher.username}</th>
              <th className="py-2">{t.teacher.grade}</th>
            </tr>
          </thead>
          <tbody>
            {students.map((s) => (
              <tr key={s.id} className="border-b border-slate-100">
                <td className="py-2">{s.name}</td>
                <td className="py-2 font-mono">{s.username}</td>
                <td className="py-2">{s.gradeId.replace("grade:", "")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
