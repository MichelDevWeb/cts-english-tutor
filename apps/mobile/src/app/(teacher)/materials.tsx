import { countBlanks, type CreateQuestionInput, type DocumentStatus } from "@cts/shared";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import {
  Camera,
  ChevronRight,
  ClipboardList,
  FileText,
  Plus,
  SpellCheck,
} from "../../components/icons";
import { AnimatedPressable, FadeInItem, SkeletonCard, useToast } from "../../components/motion";
import {
  Badge,
  BottomSheet,
  FormField,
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
  const { colors, surface } = useTheme();
  const toast = useToast();
  const [segment, setSegment] = useState<"docs" | "questions" | "sets">("docs");
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    const [{ documents }, { questions }, { sets }] = await Promise.all([
      api.listDocuments(),
      api.listQuestions(),
      api.listQuestionSets(),
    ]);
    return { documents, questions, sets };
  }, []);
  const { data, failed, refreshing, reload } = useLoad(load);

  // Quick question creator state
  const [qOpen, setQOpen] = useState(false);
  const [qType, setQType] = useState<"mcq" | "fill_blank" | "writing" | "speaking">("mcq");
  const [qStem, setQStem] = useState("");
  const [qOptA, setQOptA] = useState("");
  const [qOptB, setQOptB] = useState("");
  const [qOptC, setQOptC] = useState("");
  const [qOptD, setQOptD] = useState("");
  const [qAnswerIdx, setQAnswerIdx] = useState(0);
  const [qBlankAns, setQBlankAns] = useState("");
  const [qExplain, setQExplain] = useState("");
  const [busy, setBusy] = useState(false);

  const filteredDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.documents ?? [];
    if (!q) return list;
    return list.filter((d) => d.title.toLowerCase().includes(q));
  }, [data?.documents, query]);

  async function handleCreateQuestion() {
    if (!qStem.trim()) {
      toast.show("Nhập nội dung câu hỏi.", "error");
      return;
    }
    const base = {
      difficulty: "thong_hieu" as const,
      explanationVi: qExplain.trim() || "Xem lại kiến thức bài học nhé.",
      grammarPointCodes: [] as string[],
      sources: [],
    };
    let payload: CreateQuestionInput["question"];
    if (qType === "mcq") {
      const opts = [qOptA, qOptB, qOptC, qOptD].map((s) => s.trim()).filter(Boolean);
      if (opts.length < 2) {
        toast.show("Nhập ít nhất 2 lựa chọn.", "error");
        return;
      }
      payload = {
        ...base,
        type: "mcq",
        skill: "grammar",
        stem: qStem.trim(),
        options: opts,
        answerIndex: Math.min(qAnswerIdx, opts.length - 1),
      };
    } else if (qType === "fill_blank") {
      if (!qBlankAns.trim()) {
        toast.show("Nhập đáp án chỗ trống.", "error");
        return;
      }
      const normalized = qStem.trim().replace(/_{3}/g, "____");
      const stem = countBlanks(normalized) > 0 ? normalized : `${normalized} ____`;
      const blankCount = Math.max(1, countBlanks(stem));
      payload = {
        ...base,
        type: "fill_blank",
        skill: "vocabulary",
        stem,
        wordBank: [],
        answers: Array.from({ length: blankCount }, () => [qBlankAns.trim()]),
      };
    } else if (qType === "writing") {
      payload = {
        ...base,
        type: "writing",
        skill: "writing",
        prompt: qStem.trim(),
        minWords: null,
        maxWords: null,
        rubricVi: ["Đúng yêu cầu đề bài, rõ ý và đúng ngữ pháp"],
        sampleAnswer: null,
      };
    } else {
      payload = {
        ...base,
        type: "speaking",
        skill: "speaking",
        prompt: qStem.trim(),
        targetSentence: null,
        sampleAnswer: null,
      };
    }

    setBusy(true);
    try {
      const res = await api.createQuestion({ question: payload });
      await api.setQuestionStatus(res.question.id, "approved");
      setQOpen(false);
      setQStem("");
      setQOptA("");
      setQOptB("");
      setQOptC("");
      setQOptD("");
      setQBlankAns("");
      setQExplain("");
      await reload();
      toast.show(t.mobileTeacher.saved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProScreen
      title={t.mobileTeacher.materialsTab}
      refreshing={refreshing}
      onRefresh={() => void reload()}
      headerRight={
        segment === "questions" ? (
          <ProButton
            size="sm"
            icon={Plus}
            label={t.studentV2.createQuestion}
            onPress={() => setQOpen(true)}
          />
        ) : segment === "sets" ? (
          <ProButton
            size="sm"
            icon={Plus}
            label={t.studentV2.createSet}
            onPress={() => router.push("/teacher/set/new")}
          />
        ) : (
          <ProButton
            size="sm"
            icon={Camera}
            label={t.mobileTeacher.scanUpload}
            onPress={() => router.push("/teacher/document/upload")}
          />
        )
      }
    >
      <SegmentedControl
        options={[
          { value: "docs", label: t.mobileTeacher.docsSegment, count: data?.documents.length },
          { value: "questions", label: t.studentV2.questionsSegment, count: data?.questions.length },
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
      ) : segment === "questions" ? (
        (data?.questions ?? []).length === 0 ? (
          <ProCard style={{ alignItems: "center", padding: 24, gap: 10 }}>
            <SpellCheck size={28} color={colors.muted} />
            <Text style={{ color: colors.muted, fontWeight: "700" }}>Chưa có câu hỏi nào.</Text>
            <ProButton icon={Plus} label={t.studentV2.createQuestion} onPress={() => setQOpen(true)} />
          </ProCard>
        ) : (
          (data?.questions ?? []).map((q, idx) => (
            <FadeInItem key={q.id} index={idx}>
              <ProCard style={{ gap: 6 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Badge label={q.type} tone="primary" />
                  <Badge label={q.skill} tone="accent" />
                  <Badge label={q.status} tone={q.status === "approved" ? "primary" : "muted"} />
                </View>
                <Text style={{ fontSize: 14, color: colors.ink }}>{q.summary}</Text>
              </ProCard>
            </FadeInItem>
          ))
        )
      ) : (data?.sets ?? []).length === 0 ? (
        <ProCard style={{ alignItems: "center", padding: 24, gap: 8 }}>
          <ClipboardList size={28} color={colors.muted} />
          <Text style={{ color: colors.muted, fontWeight: "700" }}>{t.mobileTeacher.noSets}</Text>
          <ProButton
            icon={Plus}
            label={t.studentV2.createSet}
            onPress={() => router.push("/teacher/set/new")}
          />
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

      <BottomSheet
        visible={qOpen}
        title={t.studentV2.createQuestion}
        onClose={() => setQOpen(false)}
      >
        <SegmentedControl
          options={[
            { value: "mcq", label: "MCQ" },
            { value: "fill_blank", label: "Điền" },
            { value: "writing", label: "Viết" },
            { value: "speaking", label: "Nói" },
          ]}
          value={qType}
          onChange={setQType}
        />
        <FormField
          label={qType === "fill_blank" ? "Câu hỏi (dùng ___ cho chỗ trống)" : "Nội dung câu hỏi"}
          value={qStem}
          onChangeText={setQStem}
          multiline
        />
        {qType === "mcq" && (
          <>
            <FormField label="Đáp án A" value={qOptA} onChangeText={setQOptA} />
            <FormField label="Đáp án B" value={qOptB} onChangeText={setQOptB} />
            <FormField label="Đáp án C (tùy chọn)" value={qOptC} onChangeText={setQOptC} />
            <FormField label="Đáp án D (tùy chọn)" value={qOptD} onChangeText={setQOptD} />
            <View style={{ flexDirection: "row", gap: 6 }}>
              {[0, 1, 2, 3].map((i) => {
                const on = qAnswerIdx === i;
                return (
                  <Pressable
                    key={i}
                    onPress={() => setQAnswerIdx(i)}
                    style={[
                      st.ansChip,
                      {
                        backgroundColor: on ? colors.primary : surface.surface,
                        borderColor: on ? colors.primary : colors.line,
                      },
                    ]}
                  >
                    <Text style={{ fontWeight: "800", color: on ? surface.onPrimary : colors.ink }}>
                      {String.fromCharCode(65 + i)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        )}
        {qType === "fill_blank" && (
          <FormField label="Đáp án đúng" value={qBlankAns} onChangeText={setQBlankAns} />
        )}
        <FormField
          label="Giải thích tiếng Việt"
          value={qExplain}
          onChangeText={setQExplain}
          multiline
        />
        <ProButton
          label={t.mobileTeacher.save}
          loading={busy}
          onPress={() => void handleCreateQuestion()}
        />
      </BottomSheet>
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
  ansChip: {
    flex: 1,
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
