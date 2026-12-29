import { addDays, mondayOf, vietnamToday } from "@cts/shared";
import { LoadState } from "../../components/load-state";
import { ExamCard, LessonCard, WeekStrip } from "../../components/schedule";
import { EmptyState, Heading, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useLoad } from "../../lib/use-load";

async function load() {
  const today = vietnamToday();
  const monday = mondayOf(today);
  // From Monday, so the week strip also marks the days that have passed.
  const view = await api.mySchedule({ from: monday, to: addDays(today, 13) });
  return { today, monday, ...view };
}

/** Lịch học: this week, coming exams and the lessons of the next two weeks. */
export default function ScheduleScreen() {
  const { data, failed, refreshing, reload } = useLoad(load);
  return (
    <Screen title={t.nav.mySchedule} refreshing={refreshing} onRefresh={() => void reload()}>
      {data ? <Schedule {...data} /> : <LoadState failed={failed} onRetry={() => void reload()} />}
    </Screen>
  );
}

function Schedule({ today, monday, sessions, exams }: Awaited<ReturnType<typeof load>>) {
  const coming = sessions.filter((s) => s.date >= today);
  return (
    <>
      <WeekStrip
        monday={monday}
        today={today}
        marked={new Set(sessions.filter((s) => !s.cancelled).map((s) => s.date))}
      />
      {exams
        .filter((e) => e.date >= today)
        .map((e) => (
          <ExamCard key={e.id} exam={e} today={today} />
        ))}
      {coming.length === 0 ? (
        <EmptyState text={t.schedule.myNoUpcoming} />
      ) : (
        <Heading>{t.schedule.myUpcoming}</Heading>
      )}
      {coming.map((s, i) => (
        <LessonCard key={`${s.date}:${i}`} session={s} today={today} />
      ))}
    </>
  );
}
