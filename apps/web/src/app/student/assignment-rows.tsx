import { isOverdue, type MyAssignmentView } from "@cts/shared";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui";
import { formatDateTime } from "@/lib/format";
import { t } from "@/lib/i18n";

/** Assignments as large tappable rows that open the player. */
export function AssignmentRows({ assignments }: { assignments: MyAssignmentView[] }) {
  return (
    <ul className="mt-3 divide-y divide-line text-lg">
      {assignments.map((a) => {
        const finished = a.status === "submitted" || a.status === "graded";
        return (
          <li key={a.id}>
            <Link
              href={`/student/assignments/${a.id}`}
              className="-mx-2 flex min-h-16 flex-wrap items-center gap-4 rounded-xl px-2 py-4 hover:bg-primary-soft"
            >
              <span className="min-w-40 flex-1">
                <span className="block font-extrabold">{a.title}</span>
                <span className="text-base text-muted">
                  {a.questionCount} {t.learn.questionsCount}
                  {a.dueAt && ` · ${t.learn.due} ${formatDateTime(a.dueAt)}`}
                </span>
              </span>
              {a.scoreTen !== null && (
                <span className="text-2xl font-extrabold text-primary-dark">{a.scoreTen}</span>
              )}
              {!finished && isOverdue(a.dueAt) ? (
                <Badge tone="danger">{t.learn.overdue}</Badge>
              ) : (
                <Badge
                  tone={a.status === "in_progress" ? "accent" : finished ? "primary" : "neutral"}
                >
                  {t.sets.statuses[a.status]}
                </Badge>
              )}
              <span className="inline-flex items-center gap-1 font-bold text-primary-dark">
                {finished
                  ? t.play.viewResult
                  : a.status === "in_progress"
                    ? t.play.resume
                    : t.play.start}
                <ChevronRight size={20} />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
