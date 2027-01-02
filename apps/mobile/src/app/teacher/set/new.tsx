import { router } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Check, Plus } from "../../../components/icons";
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

export default function NewQuestionSetScreen() {
  const { colors, surface } = useTheme();
  const toast = useToast();

  const load = useCallback(() => api.listQuestions({ status: "approved" }), []);
  const { data, failed, reload } = useLoad(load);

  const [title, setTitle] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  function toggle(id: string) {
    haptics.selection();
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  async function create() {
    if (!title.trim() || selected.length === 0) {
      toast.show("Nhập tên bộ đề và chọn ít nhất 1 câu hỏi.", "error");
      return;
    }
    setBusy(true);
    try {
      const { set } = await api.createQuestionSet({
        title: title.trim(),
        questionIds: selected,
        shuffle: false,
      });
      toast.show(t.mobileTeacher.saved, "success");
      router.replace(`/teacher/set/${set.id}`);
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProScreen
      title={t.studentV2.createSet}
      onBack={() => router.back()}
      onRefresh={() => void reload()}
    >
      <ProCard style={{ gap: 10 }}>
        <FormField
          label={t.studentV2.setTitleLabel}
          value={title}
          onChangeText={setTitle}
          placeholder="VD: Ôn tập giữa kỳ 1 - Lớp 6"
        />
        <ProButton
          icon={Plus}
          label={`${t.studentV2.createSet} (${selected.length})`}
          loading={busy}
          onPress={() => void create()}
        />
      </ProCard>

      <SectionHeader title={t.studentV2.pickQuestions} />
      {!data && !failed ? (
        <SkeletonCard />
      ) : (data?.questions ?? []).length === 0 ? (
        <ProCard>
          <Text style={{ color: colors.muted }}>
            Chưa có câu hỏi đã duyệt nào. Hãy tạo câu hỏi trước ở tab Tài liệu → Câu hỏi.
          </Text>
        </ProCard>
      ) : (
        (data?.questions ?? []).map((q) => {
          const on = selected.includes(q.id);
          return (
            <Pressable key={q.id} onPress={() => toggle(q.id)}>
              <ProCard
                style={[
                  st.row,
                  {
                    borderColor: on ? colors.primary : colors.line,
                    backgroundColor: on ? colors["primary-soft"] : surface.surface,
                  },
                ]}
              >
                <View
                  style={[
                    st.check,
                    {
                      borderColor: on ? colors.primary : colors.line,
                      backgroundColor: on ? colors.primary : "transparent",
                    },
                  ]}
                >
                  {on && <Check size={14} color={surface.onPrimary} />}
                </View>
                <View style={{ flex: 1, gap: 4 }}>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <Badge label={q.type} tone="primary" />
                    <Badge label={q.skill} tone="muted" />
                  </View>
                  <Text style={{ fontSize: 14, color: colors.ink }}>{q.summary}</Text>
                </View>
              </ProCard>
            </Pressable>
          );
        })
      )}
    </ProScreen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  check: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
});
