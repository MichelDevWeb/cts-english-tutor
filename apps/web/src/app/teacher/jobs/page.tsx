import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";

/** AI jobs of this teacher (all jobs for an admin), newest first. */
export default async function JobsPage() {
  const { jobs } = await (await serverApi()).listJobs();
  return (
    <div className="max-w-4xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">{t.jobs.title}</h1>
        <a
          href="/teacher/jobs"
          className="rounded-md border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50"
        >
          {t.jobs.refresh}
        </a>
      </div>
      {jobs.length === 0 ? (
        <p className="mt-4 text-slate-500">{t.jobs.empty}</p>
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-2">{t.jobs.type}</th>
              <th className="py-2">{t.jobs.status}</th>
              <th className="py-2">{t.jobs.progress}</th>
              <th className="py-2">{t.jobs.createdAt}</th>
              <th className="py-2">{t.jobs.error}</th>
            </tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id} className="border-b border-slate-100">
                <td className="py-2 font-mono">{j.type}</td>
                <td className="py-2">{t.jobs.statuses[j.status]}</td>
                <td className="py-2">{Math.round(j.progress * 100)}%</td>
                <td className="py-2 text-slate-500">
                  {new Date(j.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
                </td>
                <td className="py-2 text-red-600">{j.error ?? ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
