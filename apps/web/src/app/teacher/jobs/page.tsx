import { RefreshCw } from "lucide-react";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge, buttonClass, Card, EmptyState, ProgressBar, type Tone } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";

const TONE: Record<keyof typeof t.jobs.statuses, Tone> = {
  queued: "neutral",
  running: "accent",
  succeeded: "primary",
  failed: "danger",
  waiting_budget: "accent",
};

/** AI jobs of this teacher (all jobs for an admin), newest first. */
export default async function JobsPage() {
  const { jobs } = await (await serverApi()).listJobs();
  return (
    <>
      <PageHeader title={t.jobs.title} intro={t.jobs.intro} pose="think">
        <a href="/teacher/jobs" className={buttonClass("secondary")}>
          <RefreshCw size={18} />
          {t.jobs.refresh}
        </a>
      </PageHeader>
      {jobs.length === 0 ? (
        <Card>
          <EmptyState text={t.jobs.empty} />
        </Card>
      ) : (
        <DataTable
          head={[t.jobs.type, t.jobs.status, t.jobs.progress, t.jobs.createdAt, t.jobs.error]}
        >
          {jobs.map((j) => (
            <tr key={j.id}>
              <td className="font-mono">{j.type}</td>
              <td>
                <Badge tone={TONE[j.status]}>{t.jobs.statuses[j.status]}</Badge>
              </td>
              <td>
                <div className="flex w-40 items-center gap-2">
                  <ProgressBar value={j.progress} label={t.jobs.progress} />
                  {Math.round(j.progress * 100)}%
                </div>
              </td>
              <td className="text-muted">
                {new Date(j.createdAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}
              </td>
              <td className="max-w-xs whitespace-normal text-danger">{j.error ?? ""}</td>
            </tr>
          ))}
        </DataTable>
      )}
    </>
  );
}
