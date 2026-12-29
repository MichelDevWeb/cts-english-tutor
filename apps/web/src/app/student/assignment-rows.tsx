import { formatScore, isOverdue, type MyAssignmentView } from "@cts/shared";
import Link from "next/link";
import { SkillTile } from "@/components/skill";
import { Badge, cardClass } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";

/** Assignments as large tappable cards that open the player. */
export function AssignmentRows({ assignments }: { assignments: MyAssignmentView[] }) {
  return (
    <ul className="space-y-3 text-lg">
      {assignments.map((a) => {
        const finished = a.status === "submitted" || a.status === "graded";
        return (
          <li key={a.id}>
            <Link
              href={`/student/assignments/${a.id}`}
              className={`${cardClass(true)} flex min-h-20 items-center gap-3.5 p-3.5 hover:border-primary`}
            >
              <SkillTile skill={a.skill} />
              <span className="min-w-0 flex-1">
                <span className="block font-extrabold wrap-break-word">{a.title}</span>
                <span className="block text-base text-muted">
                  {a.status === "in_progress" && `${a.answered}/`}
                  {a.questionCount} {t.learn.questionsCount}
                  {!finished && a.dueAt && ` · ${t.learn.due} ${formatDateTime(a.dueAt)}`}
                </span>
                {!finished && isOverdue(a.dueAt) && <Badge tone="danger">{t.learn.overdue}</Badge>}
              </span>
              {a.status === "submitted" ? (
                // The score is not final until the teacher has graded the open answers.
                <Badge tone="accent">{t.play.pending}</Badge>
              ) : a.scoreTen !== null ? (
                <span className="shrink-0 text-right">
                  <span className="block text-2xl font-extrabold text-primary-dark">
                    {formatScore(a.scoreTen)}
                  </span>
                  <span className="text-sm font-bold text-muted">{t.learn.points}</span>
                </span>
              ) : (
                <span className="shrink-0 rounded-full bg-primary-soft px-4 py-2.5 text-base font-extrabold text-primary-dark">
                  {finished
                    ? t.play.viewResult
                    : a.status === "in_progress"
                      ? t.play.resume
                      : t.play.start}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
