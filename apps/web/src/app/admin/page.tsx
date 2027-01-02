import { ApiError, type TeacherSummary } from "@cts/shared";
import { formatMonth, formatVnd } from "@cts/shared";
import { Banknote, GraduationCap, Sparkles, Users } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card, ProgressBar, SectionTitle } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { TeacherManager } from "./teacher-manager";

function usd(micro: number): string {
  return `$${(micro / 1_000_000).toFixed(2)}`;
}

export default async function AdminHome() {
  const api = await serverApi();
  let overview;
  let teachers: TeacherSummary[];
  try {
    [overview, { teachers }] = await Promise.all([api.adminOverview(), api.listTeachers()]);
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) throw err;
    return <PageHeader title={t.adminPanel.overviewTitle} intro={t.adminPanel.saveFailed} />;
  }

  const capRatio =
    overview.aiDailyCapUsd > 0
      ? Math.min(1, overview.aiCostTodayMicroUsd / (overview.aiDailyCapUsd * 1_000_000))
      : 0;

  return (
    <div className="space-y-8">
      <PageHeader title={t.adminPanel.overviewTitle} intro={t.adminPanel.overviewIntro} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="space-y-2">
          <div className="flex items-center gap-2.5 text-primary-dark">
            <GraduationCap size={20} aria-hidden />
            <span className="text-sm font-bold text-muted">{t.adminPanel.teachersCount}</span>
          </div>
          <p className="text-3xl font-extrabold tabular-nums">{overview.teacherCount}</p>
          {overview.pendingTeacherCount > 0 && (
            <p className="text-xs font-bold text-accent-dark tabular-nums">
              {overview.pendingTeacherCount} {t.teacherProfile.pendingApprovals}
            </p>
          )}
        </Card>
        <Card className="space-y-2">
          <div className="flex items-center gap-2.5 text-primary-dark">
            <Users size={20} aria-hidden />
            <span className="text-sm font-bold text-muted">{t.adminPanel.studentsCount}</span>
          </div>
          <p className="text-3xl font-extrabold tabular-nums">{overview.studentCount}</p>
        </Card>
        <Card className="space-y-2">
          <div className="flex items-center gap-2.5 text-accent-dark">
            <Sparkles size={20} aria-hidden />
            <span className="text-sm font-bold text-muted">{t.adminPanel.aiToday}</span>
          </div>
          <p className="text-3xl font-extrabold tabular-nums">
            {usd(overview.aiCostTodayMicroUsd)}
          </p>
          <ProgressBar value={capRatio} label={t.adminPanel.aiToday} />
          <p className="text-xs text-muted tabular-nums">
            {t.adminPanel.capOf}: ${overview.aiDailyCapUsd.toFixed(2)} · {t.adminPanel.aiMonth}:{" "}
            {usd(overview.aiCostMonthMicroUsd)}
          </p>
        </Card>
        <Card className="space-y-2">
          <div className="flex items-center gap-2.5 text-primary-dark">
            <Banknote size={20} aria-hidden />
            <span className="text-sm font-bold text-muted">
              {t.tuition.month} {formatMonth(overview.month)}
            </span>
          </div>
          <p className="text-2xl font-extrabold tabular-nums">
            {formatVnd(overview.tuitionCollectedVnd)}
          </p>
          <p className="text-xs text-muted tabular-nums">
            {t.adminPanel.tuitionDue}:{" "}
            <span className={overview.tuitionDueVnd > 0 ? "font-bold text-danger" : ""}>
              {formatVnd(overview.tuitionDueVnd)}
            </span>
          </p>
        </Card>
      </section>

      <section className="space-y-3">
        <SectionTitle title={t.adminPanel.teachersTitle} />
        <TeacherManager initialTeachers={teachers} />
      </section>
    </div>
  );
}
