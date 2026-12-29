import { Clock, Target } from "lucide-react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { Badge, buttonClass, Card, type Tone } from "../ui";

export interface ExamListProps {
  exams: {
    id: string;
    title: string;
    level: { label: string; tone: Tone };
    minutes: number;
    points: number;
    bestScore: number | null;
    href: string;
  }[];
}

/** Practice exams, one card per row. */
export function ExamList({ exams }: ExamListProps) {
  return (
    <ul className="space-y-3">
      {exams.map((e) => (
        <li key={e.id}>
          <Card play className="flex flex-wrap items-center gap-4">
            <div className="min-w-48 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-extrabold">{e.title}</h3>
                <Badge tone={e.level.tone}>{e.level.label}</Badge>
              </div>
              <p className="flex flex-wrap gap-x-4 text-sm text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={16} /> {e.minutes} {t.learn.minutes}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Target size={16} /> {e.points} {t.learn.points}
                </span>
              </p>
            </div>
            {e.bestScore !== null && (
              <p className="text-sm text-muted">
                {t.learn.bestScore}{" "}
                <strong className="text-lg text-primary-dark">{e.bestScore}</strong>
              </p>
            )}
            <Link href={e.href} className={buttonClass()}>
              {t.learn.takeExam}
            </Link>
          </Card>
        </li>
      ))}
    </ul>
  );
}
