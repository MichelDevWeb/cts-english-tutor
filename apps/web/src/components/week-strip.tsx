import { addDays, formatDay } from "@cts/shared";
import { t } from "@/lib/i18n";

const SHORT = t.learn.weekdays.split(" ");
const LONG = t.schedule.weekdays.split("|");

/** Monday to Sunday, today highlighted, a dot under the days in `marked`. */
export function WeekStrip({
  monday,
  today,
  marked,
}: {
  monday: string;
  today: string;
  marked: ReadonlySet<string>;
}) {
  return (
    <ol className="flex justify-between gap-1">
      {SHORT.map((short, i) => {
        const date = addDays(monday, i);
        const now = date === today;
        const on = marked.has(date);
        return (
          <li
            key={date}
            aria-current={now ? "date" : undefined}
            className={`flex-1 rounded-2xl py-2 text-center ${now ? "bg-primary text-white" : ""}`}
          >
            <span className="sr-only">
              {LONG[i]}, {formatDay(date).slice(0, 5)}
              {on && `: ${t.schedule.hasLesson}`}
            </span>
            <span aria-hidden>
              <span className={`block text-sm font-bold ${now ? "" : "text-muted"}`}>{short}</span>
              <span className="block text-lg leading-tight font-extrabold">{date.slice(8)}</span>
              <span
                className={`mx-auto mt-1 block size-2 rounded-full ${on ? (now ? "bg-accent" : "bg-primary") : ""}`}
              />
            </span>
          </li>
        );
      })}
    </ol>
  );
}
