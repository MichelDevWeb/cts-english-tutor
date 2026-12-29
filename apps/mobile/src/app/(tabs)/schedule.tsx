import {
  addDays,
  daysBetween,
  formatDay,
  isoWeekday,
  timeRange,
  vietnamToday,
  type MyScheduleView,
} from "@cts/shared";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { BigButton, colors, EmptyState, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";

const WEEKDAYS = t.schedule.weekdays.split("|");

/** Lịch học: coming exams and the lessons of the next two weeks. */
export default function ScheduleScreen() {
  const [view, setView] = useState<MyScheduleView | null>(null);
  const [failed, setFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const today = vietnamToday();

  const load = useCallback(async () => {
    const from = vietnamToday();
    try {
      setView(await api.mySchedule({ from, to: addDays(from, 13) }));
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (!view) {
    if (!failed) return <Screen>{null}</Screen>;
    return (
      <Screen>
        <EmptyState emoji="📡" text={t.play.loadFailed} />
        <BigButton label={t.play.retry} onPress={() => void load()} />
      </Screen>
    );
  }
  return (
    <Screen>
      <ScrollView
        contentContainerStyle={{ gap: 12, flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
      >
        {view.exams.length > 0 && <Text style={styles.heading}>{t.schedule.examsTitle}</Text>}
        {view.exams.map((e) => {
          const days = daysBetween(today, e.date);
          return (
            <View key={e.id} style={[styles.card, styles.exam]}>
              <Text style={styles.title}>{e.title}</Text>
              <Text style={styles.detail}>
                {formatDay(e.date)} ·{" "}
                {days === 0
                  ? t.schedule.examToday
                  : t.schedule.daysLeft.replace("{n}", String(days))}
              </Text>
              {e.focus ? (
                <Text style={styles.detail}>
                  {t.schedule.examFocus}: {e.focus}
                </Text>
              ) : null}
            </View>
          );
        })}
        {view.sessions.length === 0 ? (
          <EmptyState emoji="🌤️" text={t.schedule.myNoUpcoming} />
        ) : (
          <Text style={styles.heading}>{t.schedule.myUpcoming}</Text>
        )}
        {view.sessions.map((s, i) => (
          <View key={`${s.date}:${i}`} style={styles.card}>
            <Text style={styles.detail}>
              {s.date === today ? t.schedule.today : WEEKDAYS[isoWeekday(s.date) - 1]},{" "}
              {formatDay(s.date).slice(0, 5)}
            </Text>
            <Text style={[styles.title, s.cancelled && styles.cancelled]}>{timeRange(s)}</Text>
            {s.cancelled ? <Text style={styles.off}>{t.schedule.off}</Text> : null}
            {s.plan ? <Text style={styles.plan}>{s.plan}</Text> : null}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 22, fontWeight: "800", color: colors.text },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: colors.border,
    padding: 16,
    gap: 4,
  },
  exam: { backgroundColor: "#FEF3C7", borderColor: "#F59E0B" },
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  detail: { fontSize: 17, color: colors.text },
  plan: { fontSize: 18, color: colors.text },
  cancelled: { textDecorationLine: "line-through", color: colors.muted },
  off: { fontSize: 17, fontWeight: "700", color: colors.danger },
});
