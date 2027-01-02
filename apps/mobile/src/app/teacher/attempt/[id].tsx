import { formatScore, type QuestionResponse, type TeacherAttemptItem } from "@cts/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { SkeletonCard, useToast } from "../../../components/motion";
import { Badge, ProButton, ProCard, ProScreen } from "../../../components/pro-ui";
import { Text, TextInput } from "../../../components/text";
import { api } from "../../../lib/api";
import { t } from "../../../lib/i18n";
import { useTheme } from "../../../lib/theme";
import { useLoad } from "../../../lib/use-load";

function formatResponse(r: QuestionResponse | null): string {
  if (!r) return "(Chưa trả lời)";
  switch (r.type) {
    case "writing":
    case "speaking":
    case "rewrite":
      return r.text || "(Trống)";
    case "fill_blank":
    case "verb_form":
      return r.blanks.join(" | ") || "(Trống)";
    case "mcq":
    case "error_id":
    case "pronunciation":
    case "stress":
      return r.choice === null ? "(Chưa chọn)" : `Lựa chọn ${String.fromCharCode(65 + r.choice)}`;
    case "reorder":
      return r.order.join(" → ");
    case "reading":
      return r.items.map((x) => String(x)).join(" | ");
  }
}

function questionPrompt(item: TeacherAttemptItem): string {
  const q = item.question;
  if ("prompt" in q && typeof q.prompt === "string") return q.prompt;
  if ("stem" in q && typeof q.stem === "string") return q.stem;
  if ("sentence" in q && typeof q.sentence === "string") return q.sentence;
  if ("original" in q && typeof q.original === "string") return q.original;
  return q.type;
}

export default function TeacherAttemptScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, surface } = useTheme();
  const toast = useToast();

  const load = useCallback(() => api.getAttemptForTeacher(id), [id]);
  const { data, failed, reload } = useLoad(load);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  async function savePoints(questionId: string, points: number | null) {
    setSavingId(questionId);
    try {
      await api.gradeAnswer(id, questionId, { points });
      await reload();
      toast.show(t.mobileTeacher.gradeSaved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setSavingId(null);
    }
  }

  const attempt = data?.attempt;

  return (
    <ProScreen
      title={attempt?.studentName ?? t.nav.grading}
      subtitle={attempt?.title}
      onBack={() => router.back()}
      onRefresh={() => void reload()}
    >
      {!data && !failed ? (
        <View style={{ gap: 10 }}>
          <SkeletonCard lines={3} />
          <SkeletonCard lines={3} />
        </View>
      ) : failed && !attempt ? (
        <ProCard style={{ gap: 10, alignItems: "center" }}>
          <Text style={{ color: colors.muted }}>{t.play.loadFailed}</Text>
          <ProButton label={t.mobileTeacher.retry} onPress={() => void reload()} />
        </ProCard>
      ) : attempt ? (
        <>
          <ProCard style={st.summary}>
            <View>
              <Text style={{ fontSize: 13, color: colors.muted, fontWeight: "700" }}>
                Tổng điểm (thang 10)
              </Text>
              <Text tabular style={{ fontSize: 28, fontWeight: "800", color: colors["primary-dark"] }}>
                {formatScore(attempt.scoreTen)}
              </Text>
            </View>
            <Badge
              label={
                attempt.pending > 0
                  ? `${attempt.pending} ${t.teacher.answersWaiting}`
                  : "Đã chấm xong"
              }
              tone={attempt.pending > 0 ? "accent" : "primary"}
            />
          </ProCard>

          {attempt.items.map((item, idx) => {
            const draftVal =
              drafts[item.questionId] ?? (item.points !== null ? String(item.points) : "");
            const openAnswer = item.question.type === "writing" || item.question.type === "speaking";
            const busy = savingId === item.questionId;
            return (
              <ProCard key={item.questionId} style={{ gap: 10 }}>
                <View style={st.row}>
                  <Text style={{ fontSize: 15, fontWeight: "800", color: colors.ink, flex: 1 }}>
                    Câu {idx + 1} · {item.question.type}
                  </Text>
                  <Badge
                    label={
                      item.points === null
                        ? t.play.pending
                        : `${item.points}/${item.maxPoints}`
                    }
                    tone={
                      item.points === null
                        ? "accent"
                        : item.isCorrect
                          ? "primary"
                          : "danger"
                    }
                  />
                </View>

                <Text style={{ fontSize: 15, lineHeight: 22, color: colors.ink }}>
                  {questionPrompt(item)}
                </Text>

                <View style={[st.answerBox, { backgroundColor: colors.canvas, borderColor: colors.line }]}>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: colors.muted }}>
                    Bài làm của học sinh
                  </Text>
                  <Text style={{ fontSize: 15, lineHeight: 22, color: colors.ink }}>
                    {formatResponse(item.response)}
                  </Text>
                </View>

                {(openAnswer || item.points === null || drafts[item.questionId] !== undefined) && (
                  <View style={{ gap: 8 }}>
                    <View style={{ flexDirection: "row", gap: 6 }}>
                      <ProButton
                        size="sm"
                        variant="secondary"
                        label={t.mobileTeacher.zeroScore}
                        disabled={busy}
                        onPress={() => void savePoints(item.questionId, 0)}
                        style={{ flex: 1 }}
                      />
                      <ProButton
                        size="sm"
                        variant="secondary"
                        label={t.mobileTeacher.halfScore}
                        disabled={busy}
                        onPress={() =>
                          void savePoints(item.questionId, Number((item.maxPoints / 2).toFixed(2)))
                        }
                        style={{ flex: 1 }}
                      />
                      <ProButton
                        size="sm"
                        variant="primary"
                        label={t.mobileTeacher.fullScore}
                        disabled={busy}
                        onPress={() => void savePoints(item.questionId, item.maxPoints)}
                        style={{ flex: 1 }}
                      />
                    </View>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <TextInput
                        value={draftVal}
                        onChangeText={(v) =>
                          setDrafts((cur) => ({ ...cur, [item.questionId]: v }))
                        }
                        keyboardType="decimal-pad"
                        placeholder={`0 – ${item.maxPoints}`}
                        style={[
                          st.input,
                          {
                            backgroundColor: surface.inputBg,
                            borderColor: colors.line,
                            color: colors.ink,
                          },
                        ]}
                      />
                      <ProButton
                        size="sm"
                        label={t.mobileTeacher.save}
                        loading={busy}
                        onPress={() => {
                          const num = Number(draftVal.replace(",", "."));
                          if (!Number.isFinite(num) || num < 0 || num > item.maxPoints) {
                            toast.show(`Nhập từ 0 đến ${item.maxPoints}`, "error");
                            return;
                          }
                          void savePoints(item.questionId, num);
                        }}
                      />
                    </View>
                  </View>
                )}
              </ProCard>
            );
          })}
        </>
      ) : null}
    </ProScreen>
  );
}

const st = StyleSheet.create({
  summary: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  answerBox: { borderWidth: 1, borderRadius: 12, padding: 12, gap: 4 },
  input: {
    flex: 1,
    minHeight: 40,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 15,
  },
});
