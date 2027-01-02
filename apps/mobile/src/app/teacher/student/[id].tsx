import { formatDay, formatScore } from "@cts/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { StyleSheet, View } from "react-native";
import { CalendarDays, ChevronRight, Pencil } from "../../../components/icons";
import { AnimatedPressable, SkeletonCard, useToast } from "../../../components/motion";
import {
  Avatar,
  Badge,
  BottomSheet,
  FormField,
  ProButton,
  ProCard,
  ProScreen,
  SectionHeader,
} from "../../../components/pro-ui";
import { Text } from "../../../components/text";
import { api } from "../../../lib/api";
import { t } from "../../../lib/i18n";
import { useTheme } from "../../../lib/theme";
import { useLoad } from "../../../lib/use-load";

export default function TeacherStudentDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();
  const toast = useToast();

  const load = useCallback(async () => {
    const [results, profile] = await Promise.all([
      api.studentResults(id),
      api.getStudent(id),
    ]);
    return { results, profile };
  }, [id]);
  const { data, failed, refreshing, reload } = useLoad(load);

  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState("");
  const [grade, setGrade] = useState("6");
  const [parentName, setParentName] = useState("");
  const [parentPhone, setParentPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  function openEdit() {
    if (!data) return;
    setName(data.profile.name);
    setGrade(data.profile.gradeId.replace("grade:", ""));
    setParentName(data.profile.parentName ?? "");
    setParentPhone(data.profile.parentPhone ?? "");
    setNotes(data.profile.notes ?? "");
    setEditOpen(true);
  }

  async function saveProfile() {
    const gradeLevel = Number(grade);
    if (!name.trim() || gradeLevel < 1 || gradeLevel > 12) {
      toast.show(t.adminPanel.saveFailed, "error");
      return;
    }
    setBusy(true);
    try {
      await api.updateStudent(id, {
        name: name.trim(),
        gradeLevel,
        parentName: parentName.trim() || null,
        parentPhone: parentPhone.trim() || null,
        notes: notes.trim() || null,
      });
      setEditOpen(false);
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
      title={data?.profile.name ?? t.nav.students}
      subtitle={data?.profile.username ? `@${data.profile.username}` : undefined}
      onBack={() => router.back()}
      refreshing={refreshing}
      onRefresh={() => void reload()}
      headerRight={
        data ? (
          <ProButton
            size="sm"
            variant="secondary"
            icon={Pencil}
            label={t.studentV2.editStudent}
            onPress={openEdit}
          />
        ) : undefined
      }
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
      ) : data ? (
        <>
          <ProCard style={st.headerCard}>
            <Avatar name={data.profile.name} size={52} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 18, fontWeight: "800", color: colors.ink }}>
                {data.profile.name}
              </Text>
              <Text style={{ fontSize: 13, color: colors.muted }}>
                {t.mobileTeacher.gradeLabel} {data.profile.gradeId.replace("grade:", "")} ·{" "}
                {data.results.assignments.length} bài được giao
              </Text>
            </View>
            <View style={{ alignItems: "flex-end" }}>
              <Text tabular style={{ fontSize: 24, fontWeight: "800", color: colors["primary-dark"] }}>
                {data.results.averageTen !== null ? formatScore(data.results.averageTen) : "—"}
              </Text>
              <Text style={{ fontSize: 12, color: colors.muted }}>Trung bình</Text>
            </View>
          </ProCard>

          <ProCard style={{ gap: 6 }}>
            <Text style={{ fontSize: 14, fontWeight: "800", color: colors.ink }}>
              Thông tin phụ huynh & ghi chú
            </Text>
            <Text style={{ fontSize: 13, color: colors.muted }}>
              {t.studentV2.parentName}: {data.profile.parentName || "Chưa cập nhật"}
            </Text>
            <Text tabular style={{ fontSize: 13, color: colors.muted }}>
              {t.studentV2.parentPhone}: {data.profile.parentPhone || "Chưa cập nhật"}
            </Text>
            {data.profile.notes ? (
              <Text style={{ fontSize: 13, color: colors.ink, marginTop: 4 }}>
                {data.profile.notes}
              </Text>
            ) : null}
          </ProCard>

          <ProButton
            variant="secondary"
            icon={CalendarDays}
            label={t.scheduleV2.addLessonForStudent}
            onPress={() =>
              router.push({ pathname: "/(teacher)/schedule", params: { studentId: id, add: "1" } })
            }
          />

          <SectionHeader title={t.nav.assignments} />
          {data.results.assignments.length === 0 ? (
            <ProCard style={{ alignItems: "center", padding: 24 }}>
              <Text style={{ color: colors.muted }}>Học sinh chưa được giao bài nào.</Text>
            </ProCard>
          ) : (
            data.results.assignments.map((a) => {
              const canOpen = !!a.attempt?.submittedAt;
              const content = (
                <ProCard style={st.row}>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={{ fontSize: 15, fontWeight: "800", color: colors.ink }}>
                      {a.title}
                    </Text>
                    <Text style={{ fontSize: 13, color: colors.muted }}>
                      {a.dueAt ? `${t.learn.due} ${formatDay(a.dueAt.slice(0, 10))}` : "Không hạn nộp"}
                    </Text>
                  </View>
                  {a.attempt?.pending ? (
                    <Badge label={`${a.attempt.pending} chờ chấm`} tone="accent" />
                  ) : a.attempt?.scoreTen !== null && a.attempt?.scoreTen !== undefined ? (
                    <Text tabular style={{ fontSize: 18, fontWeight: "800", color: colors["primary-dark"] }}>
                      {formatScore(a.attempt.scoreTen)}
                    </Text>
                  ) : (
                    <Badge label="Chưa nộp" tone="muted" />
                  )}
                  {canOpen && <ChevronRight size={18} color={colors.muted} />}
                </ProCard>
              );
              if (!canOpen || !a.attempt) return <View key={a.assignmentId}>{content}</View>;
              const attemptId = a.attempt.id;
              return (
                <AnimatedPressable
                  key={a.assignmentId}
                  haptic="light"
                  onPress={() => router.push(`/teacher/attempt/${attemptId}`)}
                >
                  {content}
                </AnimatedPressable>
              );
            })
          )}
        </>
      ) : null}

      <BottomSheet
        visible={editOpen}
        title={t.studentV2.editStudent}
        onClose={() => setEditOpen(false)}
      >
        <FormField label="Họ và tên" value={name} onChangeText={setName} />
        <FormField
          label={t.mobileTeacher.gradeLabel}
          value={grade}
          onChangeText={setGrade}
          keyboardType="number-pad"
        />
        <FormField label={t.studentV2.parentName} value={parentName} onChangeText={setParentName} />
        <FormField
          label={t.studentV2.parentPhone}
          value={parentPhone}
          onChangeText={setParentPhone}
          keyboardType="phone-pad"
        />
        <FormField
          label={t.studentV2.notes}
          value={notes}
          onChangeText={setNotes}
          multiline
        />
        <ProButton label={t.mobileTeacher.save} loading={busy} onPress={() => void saveProfile()} />
      </BottomSheet>
    </ProScreen>
  );
}

const st = StyleSheet.create({
  headerCard: { flexDirection: "row", alignItems: "center", gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
});
