import { formatDay } from "@cts/shared";
import { router } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import { Check, ChevronRight } from "../../components/icons";
import { AnimatedPressable, FadeInItem, SkeletonCard } from "../../components/motion";
import { Avatar, Badge, ProButton, ProCard, ProScreen } from "../../components/pro-ui";
import { Text } from "../../components/text";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

export default function TeacherGradingScreen() {
  const { colors } = useTheme();
  const load = useCallback(() => api.classResults(), []);
  const { data, failed, refreshing, reload } = useLoad(load);

  const work = (data?.students ?? [])
    .flatMap((s) => s.toGrade.map((g) => ({ ...g, name: s.name })))
    .sort((a, b) => a.submittedAt.localeCompare(b.submittedAt));

  return (
    <ProScreen
      title={t.nav.grading}
      subtitle={t.teacher.gradingIntro}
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
      ) : work.length === 0 ? (
        <ProCard style={{ alignItems: "center", padding: 28, gap: 8 }}>
          <Check size={28} color={colors.primary} />
          <Text style={{ color: colors.muted, fontWeight: "700" }}>
            {t.teacher.nothingToGrade}
          </Text>
        </ProCard>
      ) : (
        work.map((w, idx) => (
          <FadeInItem key={w.attemptId} index={idx}>
            <AnimatedPressable
              haptic="light"
              onPress={() => router.push(`/teacher/attempt/${w.attemptId}`)}
            >
              <ProCard style={st.row}>
                <Avatar name={w.name} size={40} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[st.name, { color: colors.ink }]}>{w.name}</Text>
                  <Text style={[st.meta, { color: colors.muted }]} numberOfLines={2}>
                    {w.title} · {formatDay(w.submittedAt.slice(0, 10))}
                  </Text>
                </View>
                <Badge label={`${w.answers} ${t.teacher.answersWaiting}`} tone="accent" />
                <ChevronRight size={18} color={colors.muted} />
              </ProCard>
            </AnimatedPressable>
          </FadeInItem>
        ))
      )}
    </ProScreen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  name: { fontSize: 15, fontWeight: "800" },
  meta: { fontSize: 13 },
});
