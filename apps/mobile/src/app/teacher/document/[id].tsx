import { ApiError } from "@cts/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Sparkles } from "../../../components/icons";
import { SkeletonCard, useToast } from "../../../components/motion";
import { Badge, ProButton, ProCard, ProScreen, SectionHeader } from "../../../components/pro-ui";
import { Text } from "../../../components/text";
import { api } from "../../../lib/api";
import { t } from "../../../lib/i18n";
import { useTheme } from "../../../lib/theme";
import { useLoad } from "../../../lib/use-load";

export default function TeacherDocumentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ document }, extraction] = await Promise.all([
      api.getDocument(id),
      api.getExtraction(id).catch(() => null),
    ]);
    return { document, extraction };
  }, [id]);
  const { data, failed, refreshing, reload } = useLoad(load);

  async function startExtract() {
    setBusy(true);
    try {
      await api.startExtraction(id);
      toast.show(t.mobileTeacher.extractingStarted, "success");
      await reload();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.show(
        code === "already_extracted"
          ? t.mobileTeacher.alreadyExtracted
          : code === "already_running"
            ? t.mobileTeacher.alreadyRunning
            : t.mobileTeacher.errorGeneric,
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  const doc = data?.document;
  const ex = data?.extraction;

  return (
    <ProScreen
      title={doc?.title ?? t.mobileTeacher.docsSegment}
      subtitle={
        doc
          ? `${doc.gradeLevel ? `${t.mobileTeacher.gradeLabel} ${doc.gradeLevel} · ` : ""}${doc.fileCount} tệp`
          : undefined
      }
      onBack={() => router.back()}
      refreshing={refreshing}
      onRefresh={() => void reload()}
    >
      {!data && !failed ? (
        <SkeletonCard lines={3} />
      ) : failed && !doc ? (
        <ProCard style={{ gap: 10, alignItems: "center" }}>
          <Text style={{ color: colors.muted }}>{t.play.loadFailed}</Text>
          <ProButton label={t.mobileTeacher.retry} onPress={() => void reload()} />
        </ProCard>
      ) : doc ? (
        <>
          <ProCard style={{ gap: 10 }}>
            <View style={st.row}>
              <Badge label={doc.kind.toUpperCase()} tone="primary" />
              <Badge
                label={doc.status}
                tone={doc.status === "ready" ? "primary" : doc.status === "failed" ? "danger" : "accent"}
              />
              {doc.unitNumber !== null && (
                <Badge label={`Unit ${doc.unitNumber}`} tone="muted" />
              )}
            </View>
            <ProButton
              label={t.mobileTeacher.extractNow}
              icon={Sparkles}
              loading={busy}
              onPress={() => void startExtract()}
            />
          </ProCard>

          <SectionHeader title={t.mobileTeacher.ocrPreview} />
          {!ex || ex.pages.length === 0 ? (
            <ProCard>
              <Text style={{ color: colors.muted }}>{t.mobileTeacher.noExtractionYet}</Text>
            </ProCard>
          ) : (
            ex.pages.map((page) => (
              <ProCard key={page.pageNo} style={{ gap: 8 }}>
                <View style={st.row}>
                  <Text style={{ fontSize: 15, fontWeight: "800", color: colors.ink, flex: 1 }}>
                    Trang {page.pageNo}
                    {page.printedPageNo ? ` (in: ${page.printedPageNo})` : ""}
                  </Text>
                  {page.confidence !== null && (
                    <Badge
                      label={`${t.mobileTeacher.confidence}: ${Math.round(page.confidence * 100)}%`}
                      tone={page.confidence >= 0.8 ? "primary" : "accent"}
                    />
                  )}
                </View>
                {page.error ? (
                  <Text style={{ color: colors.danger, fontSize: 14 }}>{page.error}</Text>
                ) : (
                  <Text style={{ color: colors.ink, fontSize: 14, lineHeight: 20 }}>
                    {page.markdown || "(Trống)"}
                  </Text>
                )}
                {page.uncertain.length > 0 && (
                  <View style={[st.warnBox, { backgroundColor: colors["accent-soft"] }]}>
                    <Text style={{ fontSize: 12, fontWeight: "800", color: colors["accent-dark"] }}>
                      {t.mobileTeacher.uncertainNotes}
                    </Text>
                    {page.uncertain.map((u, i) => (
                      <Text key={i} style={{ fontSize: 12, color: colors["accent-dark"] }}>
                        • {u.text}: {u.reason}
                      </Text>
                    ))}
                  </View>
                )}
              </ProCard>
            ))
          )}
        </>
      ) : null}
    </ProScreen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", gap: 6 },
  warnBox: { borderRadius: 10, padding: 10, gap: 3 },
});
