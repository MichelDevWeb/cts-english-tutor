import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, Send } from "../../../components/icons";
import { SkeletonCard, useToast } from "../../../components/motion";
import {
  Badge,
  FormField,
  ProButton,
  ProCard,
  ProScreen,
  SectionHeader,
} from "../../../components/pro-ui";
import { Text } from "../../../components/text";
import { api } from "../../../lib/api";
import { haptics } from "../../../lib/haptics";
import { t } from "../../../lib/i18n";
import { useTheme } from "../../../lib/theme";
import { useLoad } from "../../../lib/use-load";

export default function TeacherSetDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors, surface } = useTheme();
  const toast = useToast();

  const load = useCallback(async () => {
    const [detail, { students }] = await Promise.all([
      api.getQuestionSet(id),
      api.listStudents(),
    ]);
    return { detail, students };
  }, [id]);
  const { data, failed, reload } = useLoad(load);

  const [picked, setPicked] = useState<string[]>([]);
  const [dueDate, setDueDate] = useState("");
  const [busy, setBusy] = useState(false);

  function toggleStudent(sid: string) {
    haptics.selection();
    setPicked((cur) => (cur.includes(sid) ? cur.filter((x) => x !== sid) : [...cur, sid]));
  }

  async function assign() {
    if (picked.length === 0) {
      toast.show("Chọn ít nhất 1 học sinh.", "error");
      return;
    }
    const dueAt = dueDate.trim() ? `${dueDate.trim()}T23:59:59+07:00` : null;
    setBusy(true);
    try {
      await api.assignQuestionSet(id, { studentIds: picked, dueAt });
      setPicked([]);
      await reload();
      toast.show(t.mobileTeacher.assignedOk, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  const detail = data?.detail;

  return (
    <ProScreen
      title={detail?.set.title ?? t.mobileTeacher.setsSegment}
      subtitle={
        detail
          ? `${detail.set.questionCount} ${t.learn.questionsCount} · ${detail.set.assignedCount} ${t.adminPanel.studentCountSuffix}`
          : undefined
      }
      onBack={() => router.back()}
      onRefresh={() => void reload()}
    >
      {!data && !failed ? (
        <SkeletonCard lines={3} />
      ) : failed && !detail ? (
        <ProCard style={{ gap: 10, alignItems: "center" }}>
          <Text style={{ color: colors.muted }}>{t.play.loadFailed}</Text>
          <ProButton label={t.mobileTeacher.retry} onPress={() => void reload()} />
        </ProCard>
      ) : detail ? (
        <>
          <ProCard style={{ gap: 12 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: colors.ink }}>
              {t.mobileTeacher.assignSet}
            </Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {(data?.students ?? []).map((stu) => {
                const on = picked.includes(stu.id);
                return (
                  <Pressable
                    key={stu.id}
                    onPress={() => toggleStudent(stu.id)}
                    style={[
                      st.chip,
                      {
                        backgroundColor: on ? colors["primary-soft"] : surface.surface,
                        borderColor: on ? colors.primary : colors.line,
                      },
                    ]}
                  >
                    {on && <Check size={14} color={colors["primary-dark"]} />}
                    <Text
                      style={{
                        fontSize: 13,
                        fontWeight: "700",
                        color: on ? colors["primary-dark"] : colors.ink,
                      }}
                    >
                      {stu.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <FormField
              label={t.mobileTeacher.dueDateLabel}
              value={dueDate}
              onChangeText={setDueDate}
              placeholder="2027-01-15"
            />
            <ProButton
              label={`${t.mobileTeacher.assignSet}${picked.length > 0 ? ` (${picked.length})` : ""}`}
              icon={Send}
              loading={busy}
              onPress={() => void assign()}
            />
          </ProCard>

          <SectionHeader title={`${detail.questions.length} ${t.learn.questionsCount}`} />
          {detail.questions.map((q, idx) => (
            <ProCard key={q.id} style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={{ fontSize: 14, fontWeight: "800", color: colors.ink }}>
                  Câu {idx + 1}
                </Text>
                <Badge label={q.type} tone="muted" />
                <Badge label={q.difficulty} tone="primary" />
              </View>
              <Text style={{ fontSize: 14, lineHeight: 20, color: colors.ink }}>{q.summary}</Text>
            </ProCard>
          ))}
        </>
      ) : null}
    </ProScreen>
  );
}

const st = StyleSheet.create({
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
});
