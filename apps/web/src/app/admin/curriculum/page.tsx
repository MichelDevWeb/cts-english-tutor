import { PageHeader } from "@/components/page-header";
import { Badge, Card } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";

const STAGE_LABEL = {
  tieu_hoc: t.adminPanel.stageTieuHoc,
  thcs: t.adminPanel.stageThcs,
  thpt: t.adminPanel.stageThpt,
} as const;

export default async function AdminCurriculumPage() {
  const { grades } = await (await serverApi()).curriculumOverview();

  return (
    <div className="space-y-6">
      <PageHeader title={t.adminPanel.curriculumTitle} intro={t.adminPanel.curriculumIntro} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {grades.map((g) => (
          <Card key={g.level} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xl font-extrabold">
                  {t.mobileTeacher.gradeLabel} {g.level}
                </p>
                <p className="text-sm text-muted">{STAGE_LABEL[g.stage]}</p>
              </div>
              <Badge tone="primary">
                {g.unitCount} {t.adminPanel.unitsCount}
              </Badge>
            </div>
            {g.textbooks.length === 0 ? (
              <p className="text-sm text-muted">{t.adminPanel.noTextbooks}</p>
            ) : (
              <ul className="divide-y divide-line text-sm">
                {g.textbooks.map((tb) => (
                  <li key={tb.id} className="flex items-center justify-between gap-2 py-2">
                    <div className="min-w-0">
                      <p className="font-bold wrap-break-word">{tb.title}</p>
                      <p className="text-xs text-muted">{tb.seriesName}</p>
                    </div>
                    <span className="shrink-0 text-xs font-bold text-muted tabular-nums">
                      {tb.unitCount} {t.adminPanel.unitsCount}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}
