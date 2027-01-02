import type { AiJobStatus } from "@cts/shared";
import { router } from "expo-router";
import { useCallback } from "react";
import { View } from "react-native";
import { Sparkles } from "../../components/icons";
import { SkeletonCard } from "../../components/motion";
import { Badge, ProButton, ProCard, ProScreen, type BadgeTone } from "../../components/pro-ui";
import { Text } from "../../components/text";
import { ProgressBar } from "../../components/ui";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

const JOB_TONE: Record<AiJobStatus, BadgeTone> = {
  queued: "muted",
  running: "accent",
  waiting_budget: "accent",
  succeeded: "primary",
  failed: "danger",
};

export default function TeacherJobsScreen() {
  const { colors } = useTheme();
  const load = useCallback(() => api.listJobs(), []);
  const { data, failed, refreshing, reload } = useLoad(load);

  return (
    <ProScreen
      title={t.mobileTeacher.aiJobsTitle}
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
      ) : (data?.jobs ?? []).length === 0 ? (
        <ProCard style={{ alignItems: "center", padding: 24, gap: 8 }}>
          <Sparkles size={28} color={colors.muted} />
          <Text style={{ color: colors.muted, fontWeight: "700" }}>{t.mobileTeacher.noJobs}</Text>
        </ProCard>
      ) : (
        (data?.jobs ?? []).map((job) => (
          <ProCard key={job.id} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <Text style={{ flex: 1, fontSize: 15, fontWeight: "800", color: colors.ink }}>
                {job.type}
              </Text>
              <Badge label={job.status} tone={JOB_TONE[job.status]} />
            </View>
            {(job.status === "running" || job.status === "queued") && (
              <ProgressBar value={job.progress} />
            )}
            {job.error && (
              <Text style={{ fontSize: 13, color: colors.danger }}>{job.error}</Text>
            )}
            <Text tabular style={{ fontSize: 12, color: colors.muted }}>
              {Math.round(job.progress * 100)}% · Lần thử {job.attempts}
            </Text>
          </ProCard>
        ))
      )}
    </ProScreen>
  );
}
