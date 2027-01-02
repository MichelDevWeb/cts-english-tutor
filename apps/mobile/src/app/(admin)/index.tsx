import { formatMonth, formatVnd } from "@cts/shared";
import { router } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import {
  ArrowLeftRight,
  Banknote,
  BookOpen,
  CircleAlert,
  GraduationCap,
  Sparkles,
  Users,
} from "../../components/icons";
import { FadeInItem, SkeletonCard } from "../../components/motion";
import {
  MenuRow,
  ProButton,
  ProCard,
  ProScreen,
  SectionHeader,
  StatCard,
} from "../../components/pro-ui";
import { Text } from "../../components/text";
import { ProgressBar } from "../../components/ui";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useAppSession } from "../../lib/session";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

const usd = (micro: number) => `$${(micro / 1_000_000).toFixed(2)}`;

export default function AdminHomeScreen() {
  const { setAdminMode } = useAppSession();
  const { colors } = useTheme();
  const load = useCallback(() => api.adminOverview(), []);
  const { data, failed, refreshing, reload } = useLoad(load);

  const capRatio =
    data && data.aiDailyCapUsd > 0
      ? Math.min(1, data.aiCostTodayMicroUsd / (data.aiDailyCapUsd * 1_000_000))
      : 0;

  return (
    <ProScreen
      title={t.adminPanel.overviewTitle}
      subtitle={data ? `${t.tuition.month} ${formatMonth(data.month)}` : undefined}
      showWorkspaceBanner={false}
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
          {data.pendingTeacherCount > 0 && (
            <FadeInItem index={0}>
              <StatCard
                icon={CircleAlert}
                label={t.teacherProfile.pendingApprovals}
                value={String(data.pendingTeacherCount)}
                tone="accent"
                hint="Bấm để xem hồ sơ & phê duyệt giáo viên mới."
                onPress={() =>
                  router.push({ pathname: "/(admin)/teachers", params: { status: "pending" } })
                }
              />
            </FadeInItem>
          )}

          <FadeInItem index={1} style={st.grid}>
            <StatCard
              icon={GraduationCap}
              label={t.adminPanel.teachersCount}
              value={String(data.teacherCount)}
              onPress={() => router.push("/(admin)/teachers")}
            />
            <StatCard
              icon={Users}
              label={t.adminPanel.studentsCount}
              value={String(data.studentCount)}
              onPress={() => router.push("/(admin)/operations")}
            />
          </FadeInItem>

          <FadeInItem index={2}>
            <StatCard
              icon={Sparkles}
              label={t.adminPanel.aiToday}
              value={usd(data.aiCostTodayMicroUsd)}
              tone={capRatio >= 0.8 ? "danger" : "accent"}
              hint={`${t.adminPanel.capOf}: $${data.aiDailyCapUsd.toFixed(2)} · ${t.adminPanel.aiMonth}: ${usd(data.aiCostMonthMicroUsd)} · ${t.adminPanel.aiJobsActive}: ${data.activeJobCount}${data.failedJobCount > 0 ? ` · Lỗi: ${data.failedJobCount}` : ""}`}
              footer={
                <View style={{ marginTop: 6 }}>
                  <ProgressBar value={capRatio} />
                </View>
              }
              onPress={() => router.push("/teacher/jobs")}
            />
          </FadeInItem>

          <FadeInItem index={3} style={st.grid}>
            <StatCard
              icon={Banknote}
              label={t.adminPanel.tuitionCollected}
              value={formatVnd(data.tuitionCollectedVnd)}
              tone="primary"
              onPress={() =>
                router.push({ pathname: "/(admin)/operations", params: { tab: "tuition" } })
              }
            />
            <StatCard
              icon={Banknote}
              label={t.adminPanel.tuitionDue}
              value={formatVnd(data.tuitionDueVnd)}
              tone={data.tuitionDueVnd > 0 ? "danger" : "primary"}
              onPress={() =>
                router.push({ pathname: "/(admin)/operations", params: { tab: "tuition" } })
              }
            />
          </FadeInItem>

          <SectionHeader title={t.adminPanel.quickActions} />
          <FadeInItem index={4}>
            <ProCard style={{ paddingVertical: 6 }}>
              <MenuRow
                icon={GraduationCap}
                label={t.adminPanel.addTeacher}
                onPress={() => router.push({ pathname: "/(admin)/teachers", params: { add: "1" } })}
              />
              <View style={{ height: 1, backgroundColor: colors.line }} />
              <MenuRow
                icon={ArrowLeftRight}
                label={t.workspace.openTeacher}
                tone="accent"
                onPress={() => setAdminMode("teacher")}
              />
              <View style={{ height: 1, backgroundColor: colors.line }} />
              <MenuRow
                icon={BookOpen}
                label={t.adminPanel.curriculumTitle}
                onPress={() => router.push("/admin/curriculum")}
              />
            </ProCard>
          </FadeInItem>
        </>
      ) : null}
    </ProScreen>
  );
}

const st = StyleSheet.create({
  grid: { flexDirection: "row", gap: 10 },
});
