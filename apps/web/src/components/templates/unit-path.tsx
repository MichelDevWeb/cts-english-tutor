import { Check } from "lucide-react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { Badge, buttonClass, Card, ProgressBar } from "../ui";

export interface UnitPathProps {
  grades: { level: number; href: string; current: boolean }[];
  units: {
    number: number;
    title: string;
    done: number;
    total: number;
    href: string;
    current: boolean;
  }[];
  lessons: { title: string; minutes: number; done: boolean; href: string }[];
}

/** Grade picker, the grade's Units, and the lessons of the current Unit. */
export function UnitPath({ grades, units, lessons }: UnitPathProps) {
  const unit = units.find((u) => u.current);
  return (
    <div className="space-y-5">
      <nav aria-label={t.learn.chooseGrade} className="flex gap-2 overflow-x-auto p-1">
        {grades.map((g) => (
          <Link
            key={g.level}
            href={g.href}
            aria-current={g.current ? "true" : undefined}
            className="flex min-h-12 shrink-0 items-center rounded-2xl border border-b-4 border-line bg-white px-4 font-extrabold aria-[current=true]:border-primary-dark aria-[current=true]:bg-primary aria-[current=true]:text-white"
          >
            {t.documents.grade} {g.level}
          </Link>
        ))}
      </nav>
      <div className="grid items-start gap-5 lg:grid-cols-[20rem_1fr]">
        <Card play>
          <h2 className="mb-3 text-lg font-extrabold">{t.learn.units}</h2>
          <ul className="space-y-1">
            {units.map((u) => (
              <li key={u.number}>
                <Link
                  href={u.href}
                  aria-current={u.current ? "true" : undefined}
                  className="block space-y-2 rounded-xl p-3 hover:bg-canvas aria-[current=true]:bg-primary-soft"
                >
                  <span className="flex justify-between gap-3 font-bold">
                    <span>
                      {u.number}. {u.title}
                    </span>
                    <span className="text-muted">
                      {u.done}/{u.total}
                    </span>
                  </span>
                  <ProgressBar value={u.done / u.total} label={u.title} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        {unit && (
          <Card play>
            <h2 className="text-lg font-extrabold">
              Unit {unit.number}: {unit.title}
            </h2>
            <p className="text-muted">
              {unit.done}/{unit.total} {t.learn.lessonsDone}
            </p>
            <ol className="mt-3 divide-y divide-line">
              {lessons.map((l, i) => (
                <li key={l.title} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-full font-extrabold ${l.done ? "bg-primary text-white" : "bg-accent-soft text-accent-dark"}`}
                  >
                    {l.done ? <Check size={22} aria-label={t.learn.done} /> : i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-bold">{l.title}</span>
                    <span className="text-sm text-muted">
                      {l.minutes} {t.learn.minutes}
                    </span>
                  </span>
                  {l.done ? (
                    <Badge tone="primary">{t.learn.done}</Badge>
                  ) : (
                    <Link href={l.href} className={buttonClass("secondary")}>
                      {t.learn.start}
                    </Link>
                  )}
                </li>
              ))}
            </ol>
          </Card>
        )}
      </div>
    </div>
  );
}
