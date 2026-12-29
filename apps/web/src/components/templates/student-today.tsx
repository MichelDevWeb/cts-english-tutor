import { Check, Flame } from "lucide-react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { Mascot } from "../mascot";
import { buttonClass, Card, ProgressRing } from "../ui";

export interface StudentTodayProps {
  tasks: { title: string; detail: string; done: boolean; href: string }[];
  /** `week`: Monday to Sunday, true when the student learned that day. */
  streak: { days: number; week: boolean[] };
  leaderboard: { name: string; points: number; isMe: boolean }[];
}

/** A student's day: tasks first, then streak and leaderboard. Large text and targets. */
export function StudentToday({ tasks, streak, leaderboard }: StudentTodayProps) {
  const done = tasks.filter((x) => x.done).length;
  const weekdays = t.learn.weekdays.split(" ");
  return (
    <div className="grid items-start gap-5 text-lg lg:grid-cols-[1fr_20rem]">
      <Card play>
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-2xl font-extrabold">{t.learn.tasks}</h2>
          <ProgressRing value={tasks.length ? done / tasks.length : 0} label={t.learn.tasks} />
        </div>
        <ul className="mt-3 divide-y divide-line">
          {tasks.map((x) => (
            <li key={x.title} className="flex flex-wrap items-center gap-4 py-4">
              <span className="min-w-40 flex-1">
                <span className="block font-extrabold">{x.title}</span>
                <span className="text-base text-muted">{x.detail}</span>
              </span>
              {x.done ? (
                <span className="inline-flex min-h-14 items-center gap-2 font-bold text-primary-dark">
                  <Check size={24} /> {t.learn.done}
                </span>
              ) : (
                <Link href={x.href} className={buttonClass("primary", "lg")}>
                  {t.learn.start}
                </Link>
              )}
            </li>
          ))}
        </ul>
        {tasks.length > 0 && done === tasks.length && (
          <div className="flex items-center gap-4 rounded-2xl bg-accent-soft p-4">
            <Mascot pose="cheer" className="size-24 shrink-0" />
            <p className="text-xl font-extrabold">{t.learn.allDone}</p>
          </div>
        )}
      </Card>
      <div className="space-y-5">
        <Card play>
          <div className="flex items-center gap-3">
            <Flame size={44} className="fill-accent text-accent" aria-hidden />
            <p>
              <span className="block text-4xl leading-none font-extrabold">{streak.days}</span>
              <span className="text-base text-muted">{t.learn.streak}</span>
            </p>
            <Mascot pose="love" className="ml-auto size-20" />
          </div>
          <ol className="mt-4 flex justify-between">
            {streak.week.map((learned, i) => (
              <li key={weekdays[i]} className="text-center text-sm font-bold text-muted">
                {weekdays[i]}
                <span
                  className={`mt-1 flex size-8 items-center justify-center rounded-full ${learned ? "bg-primary text-white" : "bg-slate-200"}`}
                >
                  {learned && <Check size={18} aria-label={t.learn.done} />}
                </span>
              </li>
            ))}
          </ol>
        </Card>
        <Card play>
          <h2 className="text-xl font-extrabold">{t.learn.leaderboard}</h2>
          <ol className="mt-2">
            {leaderboard.map((p, i) => (
              <li
                key={p.name}
                className={`flex min-h-12 items-center gap-3 rounded-xl px-3 font-bold ${p.isMe ? "bg-primary-soft" : ""}`}
              >
                <span className="w-6 text-muted">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                <span className="text-base">
                  {p.points} {t.learn.points}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}
