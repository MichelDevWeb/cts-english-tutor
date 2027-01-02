import { formatDay, formatScore } from "@cts/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import { ChevronRight } from "../../../components/icons";
import { AnimatedPressable, SkeletonCard } from "../../../components/motion";
import { Avatar, Badge, ProButton, ProCard, ProScreen } from "../../../components/pro-ui";
import { Text } from "../../../components/text";
import { api } from "../../../lib/api";
import { t } from "../../../lib/i18n";
import { useTheme } from "../../../lib/theme";
import { useLoad } from "../../../lib/use-load";

export default function TeacherStudentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const load = useCallback(() => api.studentResults(id), [id]);
  const { data, failed, refreshing, reload } = useLoad(load);

  return (
    <ProScreen
      title={data?.student.name ?? t.nav.students}
      subtitle={data?.student.username ? `@${data.student.username}` : undefined}
      onBack={() => router.back()}
      refreshing={refreshing}
      onRefresh={() => void reload()}
    >
      {!data && !failed ? (
        <View style={{ gap: 10 }}>
          <SkeletonCard />
          <SkeletonCard />
        </View>
      ) : failed && !data ? (
        <ProCard style={{ gap: 10, alignItems: "center" }}>
          <Text style={{ color: colors.muted }}>{t.play.loadFailed}</Text>
          <ProButton label={t.mobileTeacher.retry} onPress={() => void reload()} />
        </ProCard>
      ) : data ? (
        <>
          <ProCard style={st.headerCard}>
            <Avatar name={data.student.name} size={52} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: "800", color: colors.ink }}>
                {data.student.name}
              </Text>
              <Text style={{ fontSize: 13, color: colors.muted }}>
                {data.assignments.length} bài được giao
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text tabular style={{ fontSize: 24, fontWeight: "800", color: colors["primary-dark"] }}>
                {data.averageTen !== null ? formatScore(data.averageTen) : "—"}
              </Text>
              <Text style={{ fontSize: 12, color: colors.muted }}>Trung bình</Text>
            </View>
          </ProCard>

          {data.assignments.length === 0 ? (
            <ProCard style={{ alignItems: "center", padding: 24 }}>
              <Text style={{ color: colors.muted }}>Học sinh chưa được giao bài nào.</Text>
            </ProCard>
          ) : (
            data.assignments.map((a) => {
              const canOpen = !!a.attempt?.submittedAt;
              const content = (
                <ProCard style={st.row}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: 15, fontWeight: "800", color: colors.ink }}>
                      {a.title}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.muted }}>
                      {a.dueAt ? `${t.learn.due} ${formatDay(a.dueAt.slice(0, 10))}` : "Không hạn nộp"}
                    </Text>
                  </View>
                  {a.attempt?.pending ? (
                    <Badge label={`${a.attempt.pending} chờ chấm`} tone="accent" />
                  ) : a.attempt?.scoreTen !== null && a.attempt?.scoreTen !== undefined ? (
                    <Text tabular style={{ fontSize: 18, fontWeight: "800", color: colors["primary-dark"] }}>
                      {formatScore(a.attempt.scoreTen)}
                    </Text>
                  ) : (
                    <Badge label="Chưa nộp" tone="muted" />
                  )}
                  {canOpen && <ChevronRight size={18} color={colors.muted} />}
                </ProCard>
              );
              if (!canOpen || !a.attempt) return <View key={a.assignmentId}>{content}</View>;
              const attemptId = a.attempt.id;
              return (
                <AnimatedPressable
                  key={a.assignmentId}
                  haptic="light"
                  onPress={() => router.push(`/teacher/attempt/${attemptId}`)}
                >
                  {content}
                </AnimatedPressable>
              );
            })
          )}
        </>
      ) : null}
    </ProScreen>
  );
}

const st = StyleSheet.create({
  headerCard: { flexDirection: "row", alignItems: "center", gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
});
