import {
  addDays,
  daysBetween,
  formatDay,
  isoWeekday,
  timeRange,
  type MyScheduleView,
} from "@cts/shared";
import { Pressable, StyleSheet, View } from "react-native";
import { haptics } from "../lib/haptics";
import { t } from "../lib/i18n";
import { useTheme } from "../lib/theme";
import { GraduationCap } from "./icons";
import { Text } from "./text";
import { Card } from "./ui";

const SHORT = t.learn.weekdays.split(" ");
const LONG = t.schedule.weekdays.split("|");

/** Monday to Sunday, today highlighted, a dot under the days that have a lesson. */
export function WeekStrip({
  monday,
  today,
  marked,
  selectedDate,
  onSelectDate,
}: {
  monday: string;
  today: string;
  marked: ReadonlySet<string>;
  selectedDate?: string | null;
  onSelectDate?: (date: string) => void;
}) {
  const { colors, surface } = useTheme();
  return (
    <Card style={{ flexDirection: "row", padding: 8 }}>
      {SHORT.map((short, i) => {
        const date = addDays(monday, i);
        const now = date === today;
        const selected = selectedDate === date;
        const on = marked.has(date);
        const activeBg = selected
          ? colors.primary
          : now
            ? selectedDate
              ? colors["primary-soft"]
              : colors.primary
            : "transparent";
        const activeText =
          selected || (now && !selectedDate)
            ? surface.onPrimary
            : now
              ? colors["primary-dark"]
              : undefined;
        const content = (
          <View style={[s.day, { backgroundColor: activeBg }]}>
            <Text style={[s.dayName, { color: activeText ?? colors.muted }]}>{short}</Text>
            <Text tabular style={[s.dayNumber, { color: activeText ?? colors.ink }]}>
              {date.slice(8)}
            </Text>
            <View
              style={[
                s.dot,
                on && {
                  backgroundColor:
                    selected || (now && !selectedDate) ? colors.accent : colors.primary,
                },
              ]}
            />
          </View>
        );
        if (!onSelectDate) {
          return (
            <View
              key={date}
              accessible
              accessibilityLabel={`${LONG[i]}, ${formatDay(date).slice(0, 5)}${on ? `: ${t.schedule.hasLesson}` : ""}`}
              style={{ flex: 1 }}
            >
              {content}
            </View>
          );
        }
        return (
          <Pressable
            key={date}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${LONG[i]}, ${formatDay(date).slice(0, 5)}${on ? `: ${t.schedule.hasLesson}` : ""}`}
            onPress={() => {
              haptics.selection();
              onSelectDate(date);
            }}
            style={{ flex: 1 }}
          >
            {content}
          </Pressable>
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
  const { colors, surface } = useTheme();
  const now = session.date === today;
  const day = isoWeekday(session.date) - 1;
  const text = { color: now ? surface.onPrimary : colors["primary-dark"] };
  return (
    <Card style={s.row}>
      <View
        style={[
          s.date,
          { backgroundColor: now ? colors.primary : colors["primary-soft"] },
        ]}
      >
        <Text style={[s.dayName, text]}>{SHORT[day]}</Text>
        <Text tabular style={[s.dateNumber, text]}>
          {session.date.slice(8)}
        </Text>
      </View>
      <View style={s.body}>
        <Text
          tabular
          style={[
            s.title,
            { color: session.cancelled ? colors.muted : colors.ink },
            session.cancelled && s.cancelled,
          ]}
        >
          {timeRange(session)}
        </Text>
        <Text style={[s.detail, { color: colors.muted }]}>
          {session.cancelled
            ? t.schedule.off
            : `${now ? t.schedule.today : LONG[day]}, ${formatDay(session.date).slice(0, 5)}`}
        </Text>
        {session.plan ? <Text style={[s.plan, { color: colors.ink }]}>{session.plan}</Text> : null}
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
  const { colors } = useTheme();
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
        <Text style={[s.title, { color: colors.ink }]}>
          {exam.title}:{" "}
          {days === 0 ? t.schedule.examToday : t.schedule.daysLeft.replace("{n}", String(days))}
        </Text>
        <Text style={[s.detail, { color: colors["accent-dark"] }]}>{formatDay(exam.date)}</Text>
        {exam.focus ? <Text style={[s.plan, { color: colors.ink }]}>{exam.focus}</Text> : null}
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  day: { alignItems: "center", borderRadius: 14, paddingVertical: 8 },
  dayName: { fontSize: 14, fontWeight: "700" },
  dayNumber: { fontSize: 18, fontWeight: "800" },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 14 },
  date: {
    width: 56,
    paddingVertical: 6,
    borderRadius: 16,
    alignItems: "center",
  },
  dateNumber: { fontSize: 22, lineHeight: 28, fontWeight: "800" },
  body: { flex: 1, gap: 2 },
  title: { fontSize: 19, fontWeight: "800" },
  detail: { fontSize: 16 },
  plan: { fontSize: 17, lineHeight: 24 },
  cancelled: { textDecorationLine: "line-through" },
});
