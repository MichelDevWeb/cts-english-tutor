import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { Avatar, Badge, buttonClass, Card, EmptyState } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";

/** Chờ chấm: submitted work with open answers (writing, speaking), oldest first. */
export default async function GradingPage() {
  const { students } = await (await serverApi()).classResults();
  const work = students
    .flatMap((s) => s.toGrade.map((g) => ({ ...g, name: s.name })))
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));
  return (
    <>
      <PageHeader title={t.nav.grading} intro={t.teacher.gradingIntro} />
      <Card>
        {work.length === 0 ? (
          <EmptyState text={t.teacher.nothingToGrade} pose="wink" />
        ) : (
          <ul className="divide-y divide-line">
            {work.map((w) => (
              <li key={w.attemptId} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                <Avatar name={w.name} />
                <div className="min-w-40 flex-1">
                  <p className="font-extrabold wrap-break-word">{w.name}</p>
                  <p className="text-sm text-muted wrap-break-word">
                    {w.title} · {t.results.submittedAt} {formatDateTime(w.submittedAt)}
                  </p>
                </div>
                <Badge tone="accent">
                  {w.answers} {t.teacher.answersWaiting}
                </Badge>
                <Link
                  href={`/teacher/attempts/${w.attemptId}`}
                  className={buttonClass("secondary")}
                >
                  {t.teacher.gradeNow}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
