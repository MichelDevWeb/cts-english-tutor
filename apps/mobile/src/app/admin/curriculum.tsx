import type { SchoolStage } from "@cts/shared";
import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { SkeletonCard } from "../../components/motion";
import { Badge, ProButton, ProCard, ProScreen } from "../../components/pro-ui";
import { Text } from "../../components/text";
import { api } from "../../lib/api";
import { haptics } from "../../lib/haptics";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

const STAGE_LABEL: Record<SchoolStage, string> = {
  tieu_hoc: t.adminPanel.stageTieuHoc,
  thcs: t.adminPanel.stageThcs,
  thpt: t.adminPanel.stageThpt,
};

export default function CurriculumOverviewScreen() {
  const { colors, surface } = useTheme();
  const [stage, setStage] = useState<"all" | SchoolStage>("all");
  const load = useCallback(() => api.curriculumOverview(), []);
  const { data, failed, refreshing, reload } = useLoad(load);

  const grades = (data?.grades ?? []).filter((g) => stage === "all" || g.stage === stage);

  return (
    <ProScreen
      title={t.adminPanel.curriculumTitle}
      subtitle={t.adminPanel.curriculumIntro}
      showWorkspaceBanner={false}
      onBack={() => router.back()}
      refreshing={refreshing}
      onRefresh={() => void reload()}
    >
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
        {(
          [
            { key: "all", label: t.adminPanel.allStages },
            { key: "tieu_hoc", label: t.adminPanel.stageTieuHoc },
            { key: "thcs", label: t.adminPanel.stageThcs },
            { key: "thpt", label: t.adminPanel.stageThpt },
          ] as const
        ).map((opt) => {
          const active = stage === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => {
                haptics.selection();
                setStage(opt.key);
              }}
              style={[
                st.pill,
                {
                  backgroundColor: active ? colors["primary-soft"] : surface.surface,
                  borderColor: active ? colors.primary : colors.line,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 13,
                  fontWeight: "800",
                  color: active ? colors["primary-dark"] : colors.muted,
                }}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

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
      ) : (
        grades.map((g) => (
          <ProCard key={g.level} style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View>
                <Text style={{ fontSize: 17, fontWeight: "800", color: colors.ink }}>
                  {t.mobileTeacher.gradeLabel} {g.level}
                </Text>
                <Text style={{ fontSize: 12, color: colors.muted }}>{STAGE_LABEL[g.stage]}</Text>
              </View>
              <Badge label={`${g.unitCount} ${t.adminPanel.unitsCount}`} tone="primary" />
            </View>
            {g.textbooks.length === 0 ? (
              <Text style={{ fontSize: 13, color: colors.muted }}>{t.adminPanel.noTextbooks}</Text>
            ) : (
              g.textbooks.map((tb, idx) => (
                <View
                  key={tb.id}
                  style={[
                    st.tbRow,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 8 },
                  ]}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: "700", color: colors.ink }}>
                      {tb.title}
                    </Text>
                    <Text style={{ fontSize: 12, color: colors.muted }}>{tb.seriesName}</Text>
                  </View>
                  <Text tabular style={{ fontSize: 12, fontWeight: "700", color: colors.muted }}>
                    {tb.unitCount} {t.adminPanel.unitsCount}
                  </Text>
                </View>
              ))
            )}
          </ProCard>
        ))
      )}
    </ProScreen>
  );
}

const st = StyleSheet.create({
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  tbRow: { flexDirection: "row", alignItems: "center", gap: 8 },
});
