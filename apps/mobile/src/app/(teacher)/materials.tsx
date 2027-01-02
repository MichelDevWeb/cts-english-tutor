import type { DocumentStatus } from "@cts/shared";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Camera, ChevronRight, ClipboardList, FileText } from "../../components/icons";
import { AnimatedPressable, FadeInItem, SkeletonCard } from "../../components/motion";
import {
  Badge,
  ProButton,
  ProCard,
  ProScreen,
  SearchField,
  SegmentedControl,
  type BadgeTone,
} from "../../components/pro-ui";
import { Text } from "../../components/text";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

const STATUS_TONE: Record<DocumentStatus, BadgeTone> = {
  uploaded: "muted",
  extracting: "accent",
  review: "accent",
  ready: "primary",
  failed: "danger",
};

const STATUS_LABEL: Record<DocumentStatus, string> = {
  uploaded: "Đã tải lên",
  extracting: "Đang trích xuất",
  review: "Chờ duyệt",
  ready: "Sẵn sàng",
  failed: "Lỗi",
};

export default function TeacherMaterialsScreen() {
  const { colors } = useTheme();
  const [segment, setSegment] = useState<"docs" | "sets">("docs");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    const [{ documents }, { sets }] = await Promise.all([
      api.listDocuments(),
      api.listQuestionSets(),
    ]);
    return { documents, sets };
  }, []);
  const { data, failed, refreshing, reload } = useLoad(load);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.documents ?? [];
    if (!q) return list;
    return list.filter((d) => d.title.toLowerCase().includes(q));
  }, [data?.documents, query]);

  return (
    <ProScreen
      title={t.mobileTeacher.materialsTab}
      refreshing={refreshing}
      onRefresh={() => void reload()}
      headerRight={
        <ProButton
          size="sm"
          icon={Camera}
          label={t.mobileTeacher.scanUpload}
          onPress={() => router.push("/teacher/document/upload")}
        />
      }
    >
      <SegmentedControl
        options={[
          { value: "docs", label: t.mobileTeacher.docsSegment, count: data?.documents.length },
          { value: "sets", label: t.mobileTeacher.setsSegment, count: data?.sets.length },
        ]}
        value={segment}
        onChange={setSegment}
      />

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
      ) : segment === "docs" ? (
        <>
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder={t.mobileTeacher.searchDocs}
          />
          {filteredDocs.length === 0 ? (
            <ProCard style={{ alignItems: "center", padding: 24, gap: 10 }}>
              <FileText size={28} color={colors.muted} />
              <Text style={{ color: colors.muted, fontWeight: "700" }}>
                {t.mobileTeacher.noDocs}
              </Text>
              <ProButton
                icon={Camera}
                label={t.mobileTeacher.scanUpload}
                onPress={() => router.push("/teacher/document/upload")}
              />
            </ProCard>
          ) : (
            filteredDocs.map((doc, idx) => (
              <FadeInItem key={doc.id} index={idx}>
                <AnimatedPressable
                  haptic="light"
                  onPress={() => router.push(`/teacher/document/${doc.id}`)}
                >
                  <ProCard style={st.row}>
                    <View style={[st.iconBox, { backgroundColor: colors["primary-soft"] }]}>
                      <FileText size={20} color={colors["primary-dark"]} />
                    </View>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={[st.title, { color: colors.ink }]} numberOfLines={2}>
                        {doc.title}
                      </Text>
                      <Text style={[st.meta, { color: colors.muted }]}>
                        {doc.gradeLevel ? `${t.mobileTeacher.gradeLabel} ${doc.gradeLevel}` : ""}
                        {doc.pageCount ? ` · ${doc.pageCount} trang` : ` · ${doc.fileCount} tệp`}
                      </Text>
                    </View>
                    <Badge label={STATUS_LABEL[doc.status]} tone={STATUS_TONE[doc.status]} />
                  </ProCard>
                </AnimatedPressable>
              </FadeInItem>
            ))
          )}
        </>
      ) : (data?.sets ?? []).length === 0 ? (
        <ProCard style={{ alignItems: "center", padding: 24, gap: 8 }}>
          <ClipboardList size={28} color={colors.muted} />
          <Text style={{ color: colors.muted, fontWeight: "700" }}>{t.mobileTeacher.noSets}</Text>
        </ProCard>
      ) : (
        (data?.sets ?? []).map((set, idx) => (
          <FadeInItem key={set.id} index={idx}>
            <AnimatedPressable
              haptic="light"
              onPress={() => router.push(`/teacher/set/${set.id}`)}
            >
              <ProCard style={st.row}>
                <View style={[st.iconBox, { backgroundColor: colors["accent-soft"] }]}>
                  <ClipboardList size={20} color={colors["accent-dark"]} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[st.title, { color: colors.ink }]} numberOfLines={2}>
                    {set.title}
                  </Text>
                  <Text style={[st.meta, { color: colors.muted }]}>
                    {set.questionCount} {t.learn.questionsCount}
                    {` · ${set.assignedCount} ${t.adminPanel.studentCountSuffix}`}
                  </Text>
                </View>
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
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  title: { fontSize: 15, fontWeight: "800" },
  meta: { fontSize: 13 },
});
