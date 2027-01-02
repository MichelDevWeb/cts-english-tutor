import {
  addDays,
  daysBetween,
  formatDay,
  formatVnd,
  minuteToTime,
  sessionsOverlap,
  tuitionBalance,
  vietnamToday,
} from "@cts/shared";
import { router } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import {
  Banknote,
  CalendarDays,
  GraduationCap,
  PenLine,
  Sparkles,
} from "../../components/icons";
import { FadeInItem, SkeletonCard } from "../../components/motion";
import {
  Avatar,
  Badge,
  ProButton,
  ProCard,
  ProScreen,
  SectionHeader,
  StatCard,
} from "../../components/pro-ui";
import { Text } from "../../components/text";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useAppSession } from "../../lib/session";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

export default function TeacherHomeScreen() {
  const { me } = useAppSession();
  const { colors } = useTheme();
  const load = useCallback(async () => {
    const today = vietnamToday();
    const month = today.slice(0, 7);
    const [schedule, results, tuition, docs] = await Promise.all([
      api.teacherSchedule({ from: today, to: addDays(today, 14) }),
      api.classResults(),
      api.tuition(month),
      api.listDocuments(),
    ]);
    return { today, schedule, results, tuition, docs };
  }, []);
  const { data, failed, refreshing, reload } = useLoad(load);

  const pendingGrading =
    data?.results.students.reduce((sum, s) => sum + s.toGrade.reduce((n, g) => n + g.answers, 0), 0) ?? 0;
  const owingList = (data?.tuition.students ?? []).filter((s) => tuitionBalance(s).due > 0);
  const owingTotal = owingList.reduce((sum, s) => sum + tuitionBalance(s).due, 0);
  const todayLessons = (data?.schedule.sessions ?? []).filter((s) => s.date === data?.today);
  const upcomingExams = data?.schedule.exams ?? [];
  const docCount = data?.docs.documents.length ?? 0;

  return (
    <ProScreen
      title={`${t.student.hello} ${me?.name ?? ""}!`}
      subtitle={data ? formatDay(data.today) : undefined}
      refreshing={refreshing}
      onRefresh={() => void reload()}
    >
      {!data && !failed ? (
        <View style={{ gap: 10 }}>
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </View>
      ) : failed && !data ? (
        <ProCard style={{ gap: 10, alignItems: "center" }}>
          <Text style={{ color: colors.muted }}>{t.play.loadFailed}</Text>
          <ProButton label={t.mobileTeacher.retry} onPress={() => void reload()} />
        </ProCard>
      ) : data ? (
        <>
          <FadeInItem index={0} style={st.grid}>
            <StatCard
              icon={PenLine}
              label={t.nav.tabGrading}
              value={String(pendingGrading)}
              hint={pendingGrading > 0 ? t.teacher.answersWaiting : t.teacher.nothingToGrade}
              tone={pendingGrading > 0 ? "accent" : "primary"}
              onPress={() => router.push("/teacher/grading")}
            />
            <StatCard
              icon={Banknote}
              label={t.tuition.owing}
              value={String(owingList.length)}
              hint={owingTotal > 0 ? formatVnd(owingTotal) : t.tuition.noticeSettled}
              tone={owingTotal > 0 ? "danger" : "primary"}
              onPress={() => router.push({ pathname: "/(teacher)/students", params: { tab: "tuition" } })}
            />
          </FadeInItem>
          <FadeInItem index={1} style={st.grid}>
            <StatCard
              icon={CalendarDays}
              label={t.teacher.todayLessons}
              value={String(todayLessons.length)}
              tone="primary"
              onPress={() => router.push("/(teacher)/schedule")}
            />
            <StatCard
              icon={Sparkles}
              label={t.mobileTeacher.docsSegment}
              value={String(docCount)}
              tone="primary"
              onPress={() => router.push("/(teacher)/materials")}
            />
          </FadeInItem>

          <SectionHeader
            title={t.teacher.todayLessons}
            right={
              <ProButton
                size="sm"
                variant="ghost"
                label={t.teacher.wholeWeek}
                onPress={() => router.push("/(teacher)/schedule")}
              />
            }
          />
          <FadeInItem index={2}>
            <ProCard style={{ gap: 12 }}>
              {todayLessons.length === 0 ? (
                <Text style={{ color: colors.muted, paddingVertical: 6 }}>
                  {t.teacher.noLessonsToday}
                </Text>
              ) : (
                todayLessons.map((s, idx) => {
                  const overlap = data.schedule.sessions.some((o) => sessionsOverlap(s, o));
                  return (
                    <View
                      key={s.id ?? `${s.slotId}:${s.slotDate}`}
                      style={[
                        st.lessonRow,
                        idx > 0 && { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 10 },
                      ]}
                    >
                      <View style={{ width: 54 }}>
                        <Text tabular style={[st.time, { color: colors["primary-dark"] }]}>
                          {minuteToTime(s.startMinute)}
                        </Text>
                        <Text tabular style={{ fontSize: 12, color: colors.muted }}>
                          {minuteToTime(s.startMinute + s.durationMinutes)}
                        </Text>
                      </View>
                      <Avatar name={s.studentName} size={36} />
                      <View style={{ flex: 1 }}>
                        <Text style={[st.name, { color: colors.ink }]}>{s.studentName}</Text>
                        <Text style={{ fontSize: 13, color: colors.muted }} numberOfLines={2}>
                          {s.plan || t.schedule.noPlan}
                        </Text>
                      </View>
                      {s.cancelled ? (
                        <Badge label={t.schedule.off} tone="muted" />
                      ) : overlap ? (
                        <Badge label={t.schedule.overlap} tone="danger" />
                      ) : null}
                    </View>
                  );
                })
              )}
            </ProCard>
          </FadeInItem>

          {upcomingExams.length > 0 && (
            <>
              <SectionHeader title={t.schedule.examsTitle} />
              <FadeInItem index={3} style={{ gap: 8 }}>
                {upcomingExams.slice(0, 4).map((e) => (
                  <ProCard key={e.id} style={st.lessonRow}>
                    <View style={[st.examBadge, { backgroundColor: colors["accent-soft"] }]}>
                      <Text tabular style={{ fontSize: 17, fontWeight: "800", color: colors["accent-dark"] }}>
                        {daysBetween(data.today, e.date)}
                      </Text>
                      <Text style={{ fontSize: 10, fontWeight: "700", color: colors["accent-dark"] }}>
                        {t.teacher.days}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={[st.name, { color: colors.ink }]}>{e.title}</Text>
                      <Text style={{ fontSize: 13, color: colors.muted }}>
                        {e.studentName} · {formatDay(e.date)}
                      </Text>
                    </View>
                    <GraduationCap size={20} color={colors["accent-dark"]} />
                  </ProCard>
                ))}
              </FadeInItem>
            </>
          )}
        </>
      ) : null}
    </ProScreen>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: "row", gap: 10 },
  lessonRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  time: { fontSize: 15, fontWeight: "800" },
  name: { fontSize: 15, fontWeight: "800" },
  examBadge: {
    width: 48,
    paddingVertical: 4,
    borderRadius: 12,
    alignItems: "center",
  },
});
