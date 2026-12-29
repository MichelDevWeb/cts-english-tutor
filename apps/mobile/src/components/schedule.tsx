import {
  addDays,
  daysBetween,
  formatDay,
  isoWeekday,
  timeRange,
  type MyScheduleView,
} from "@cts/shared";
import { GraduationCap } from "./icons";
import { StyleSheet, View } from "react-native";
import { t } from "../lib/i18n";
import { Text } from "./text";
import { Card, colors } from "./ui";

const SHORT = t.learn.weekdays.split(" ");
const LONG = t.schedule.weekdays.split("|");

/** Monday to Sunday, today highlighted, a dot under the days that have a lesson. */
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
    <Card style={{ flexDirection: "row", padding: 8 }}>
      {SHORT.map((short, i) => {
        const date = addDays(monday, i);
        const now = date === today;
        const on = marked.has(date);
        return (
          <View
            key={date}
            accessible
            accessibilityLabel={`${LONG[i]}, ${formatDay(date).slice(0, 5)}${on ? `: ${t.schedule.hasLesson}` : ""}`}
            style={[s.day, now && { backgroundColor: colors.primary }]}
          >
            <Text style={[s.dayName, now && { color: "#fff" }]}>{short}</Text>
            <Text style={[s.dayNumber, now && { color: "#fff" }]}>{date.slice(8)}</Text>
            <View
              style={[s.dot, on && { backgroundColor: now ? colors.accent : colors.primary }]}
            />
          </View>
        );
      })}
    </Card>
  );
}

export function LessonCard({
  session,
  today,
}: {
  session: MyScheduleView["sessions"][number];
  today: string;
}) {
  const now = session.date === today;
  const day = isoWeekday(session.date) - 1;
  const text = { color: now ? "#fff" : colors["primary-dark"] };
  return (
    <Card style={s.row}>
      <View style={[s.date, now && { backgroundColor: colors.primary }]}>
        <Text style={[s.dayName, text]}>{SHORT[day]}</Text>
        <Text style={[s.dateNumber, text]}>{session.date.slice(8)}</Text>
      </View>
      <View style={s.body}>
        <Text style={[s.title, session.cancelled && s.cancelled]}>{timeRange(session)}</Text>
        <Text style={s.detail}>
          {session.cancelled
            ? t.schedule.off
            : `${now ? t.schedule.today : LONG[day]}, ${formatDay(session.date).slice(0, 5)}`}
        </Text>
        {session.plan ? <Text style={s.plan}>{session.plan}</Text> : null}
      </View>
    </Card>
  );
}

export function ExamCard({
  exam,
  today,
}: {
  exam: MyScheduleView["exams"][number];
  today: string;
}) {
  const days = daysBetween(today, exam.date);
  return (
    <Card
      style={[
        s.row,
        { backgroundColor: colors["accent-soft"], borderColor: colors["accent-edge"] },
      ]}
    >
      <GraduationCap size={28} color={colors["accent-dark"]} />
      <View style={s.body}>
        <Text style={s.title}>
          {exam.title}:{" "}
          {days === 0 ? t.schedule.examToday : t.schedule.daysLeft.replace("{n}", String(days))}
        </Text>
        <Text style={[s.detail, { color: colors["accent-dark"] }]}>{formatDay(exam.date)}</Text>
        {exam.focus ? <Text style={s.plan}>{exam.focus}</Text> : null}
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  day: { flex: 1, alignItems: "center", borderRadius: 14, paddingVertical: 8 },
  dayName: { fontSize: 14, fontWeight: "700", color: colors.muted },
  dayNumber: { fontSize: 18, fontWeight: "800", color: colors.ink },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  date: {
    width: 56,
    paddingVertical: 6,
    borderRadius: 16,
    alignItems: "center",
    backgroundColor: colors["primary-soft"],
  },
  dateNumber: { fontSize: 22, lineHeight: 28, fontWeight: "800" },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 19, fontWeight: "800", color: colors.ink },
  detail: { fontSize: 16, color: colors.muted },
  plan: { fontSize: 17, lineHeight: 24, color: colors.ink },
  cancelled: { textDecorationLine: "line-through", color: colors.muted },
});
