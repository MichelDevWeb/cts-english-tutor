import {
  addDays,
  daysBetween,
  formatDay,
  isoWeekday,
  mondayOf,
  timeRange,
  vietnamToday,
  type SessionView,
} from "@cts/shared";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "../../components/icons";
import { AnimatedPressable, SkeletonCard, useToast } from "../../components/motion";
import {
  Avatar,
  Badge,
  BottomSheet,
  FormField,
  ProButton,
  ProCard,
  ProScreen,
  SegmentedControl,
  SwipeableRow,
} from "../../components/pro-ui";
import { WeekStrip } from "../../components/schedule";
import { Text } from "../../components/text";
import { api } from "../../lib/api";
import { haptics } from "../../lib/haptics";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

export default function TeacherScheduleScreen() {
  const { colors, surface } = useTheme();
  const toast = useToast();
  const today = vietnamToday();
  const [monday, setMonday] = useState(() => mondayOf(today));
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [tab, setTab] = useState<"lessons" | "exams">("lessons");

  const load = useCallback(async () => {
    const [schedule, { students }] = await Promise.all([
      api.teacherSchedule({ from: monday, to: addDays(monday, 6) }),
      api.listStudents(),
    ]);
    return { schedule, students };
  }, [monday]);
  const { data, failed, refreshing, reload } = useLoad(load);

  const [editing, setEditing] = useState<SessionView | null>(null);
  const [editPlan, setEditPlan] = useState("");
  const [editFee, setEditFee] = useState("");
  const [editStart, setEditStart] = useState("");
  const [editDuration, setEditDuration] = useState("");
  const [editCancelled, setEditCancelled] = useState(false);
  const [busy, setBusy] = useState(false);

  const [addOpen, setAddOpen] = useState(false);
  const [addKind, setAddKind] = useState<"session" | "slot" | "exam">("session");
  const [studentId, setStudentId] = useState("");
  const [newDate, setNewDate] = useState(today);
  const [newWeekday, setNewWeekday] = useState(String(isoWeekday(today)));
  const [newTime, setNewTime] = useState("18:00");
  const [newDuration, setNewDuration] = useState("90");
  const [newFee, setNewFee] = useState("200000");
  const [newTitle, setNewTitle] = useState("");
  const [newPlan, setNewPlan] = useState("");

  function openEdit(s: SessionView) {
    setEditing(s);
    setEditPlan(s.plan);
    setEditFee(String(s.fee));
    const h = String(Math.floor(s.startMinute / 60)).padStart(2, "0");
    const m = String(s.startMinute % 60).padStart(2, "0");
    setEditStart(`${h}:${m}`);
    setEditDuration(String(s.durationMinutes));
    setEditCancelled(s.cancelled);
  }

  function parseMinute(hhmm: string): number | null {
    const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
    if (!match) return null;
    const h = Number(match[1]);
    const m = Number(match[2]);
    if (h < 0 || h > 23 || m < 0 || m > 59) return null;
    return h * 60 + m;
  }

  async function saveSession() {
    if (!editing) return;
    const startMinute = parseMinute(editStart);
    const durationMinutes = Number(editDuration);
    const fee = Number(editFee);
    if (startMinute === null || durationMinutes < 15 || !Number.isFinite(fee) || fee < 0) {
      toast.show(t.adminPanel.saveFailed, "error");
      return;
    }
    setBusy(true);
    try {
      await api.saveSession(editing, {
        date: editing.date,
        startMinute,
        durationMinutes,
        fee,
        plan: editPlan.trim(),
        cancelled: editCancelled,
      });
      setEditing(null);
      await reload();
      toast.show(t.mobileTeacher.saved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  async function toggleCancel(s: SessionView) {
    try {
      await api.saveSession(s, {
        date: s.date,
        startMinute: s.startMinute,
        durationMinutes: s.durationMinutes,
        fee: s.fee,
        plan: s.plan,
        cancelled: !s.cancelled,
      });
      await reload();
      toast.show(s.cancelled ? t.mobileTeacher.restoreLesson : t.mobileTeacher.cancelLesson, "info");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    }
  }

  async function deleteOneOff() {
    if (!editing?.id || editing.slotId) return;
    setBusy(true);
    try {
      await api.deleteSession(editing.id);
      setEditing(null);
      await reload();
      toast.show(t.mobileTeacher.deleted, "info");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleAdd() {
    const sid = studentId || data?.students[0]?.id;
    if (!sid) {
      toast.show("Hãy tạo học sinh trước.", "error");
      return;
    }
    setBusy(true);
    try {
      if (addKind === "exam") {
        if (!newTitle.trim()) {
          toast.show("Nhập tên kỳ thi.", "error");
          setBusy(false);
          return;
        }
        await api.createExam({
          studentId: sid,
          title: newTitle.trim(),
          date: newDate.trim(),
          focus: newPlan.trim(),
        });
      } else {
        const startMinute = parseMinute(newTime);
        const durationMinutes = Number(newDuration);
        const fee = Number(newFee);
        if (startMinute === null || durationMinutes < 15 || !Number.isFinite(fee)) {
          toast.show(t.adminPanel.saveFailed, "error");
          setBusy(false);
          return;
        }
        if (addKind === "slot") {
          const weekday = Number(newWeekday);
          await api.createSlot({
            studentId: sid,
            weekday,
            startMinute,
            durationMinutes,
            fee,
            startsOn: newDate.trim(),
          });
        } else {
          await api.createSession({
            studentId: sid,
            date: newDate.trim(),
            startMinute,
            durationMinutes,
            fee,
            plan: newPlan.trim(),
            cancelled: false,
          });
        }
      }
      setAddOpen(false);
      setNewTitle("");
      setNewPlan("");
      await reload();
      toast.show(t.mobileTeacher.saved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  const sessions = data?.schedule.sessions ?? [];
  const filteredSessions = selectedDate
    ? sessions.filter((s) => s.date === selectedDate)
    : sessions;
  const marked = new Set(sessions.filter((s) => !s.cancelled).map((s) => s.date));

  return (
    <ProScreen
      title={t.nav.tabSchedule}
      refreshing={refreshing}
      onRefresh={() => void reload()}
      headerRight={
        <ProButton
          size="sm"
          icon={Plus}
          label={t.mobileTeacher.addSchedule}
          onPress={() => {
            if (!studentId && data?.students[0]) setStudentId(data.students[0].id);
            setAddOpen(true);
          }}
        />
      }
    >
      <SegmentedControl
        options={[
          { value: "lessons", label: t.mobileTeacher.lessonsSegment },
          { value: "exams", label: t.mobileTeacher.examsSegment },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "lessons" && (
        <>
          <ProCard style={st.weekBar}>
            <Pressable
              onPress={() => {
                haptics.selection();
                setMonday((m) => addDays(m, -7));
                setSelectedDate(null);
              }}
              style={[st.iconCircle, { borderColor: colors.line }]}
            >
              <ChevronLeft size={18} color={colors.ink} />
            </Pressable>
            <Pressable
              onPress={() => {
                setMonday(mondayOf(today));
                setSelectedDate(null);
              }}
            >
              <Text tabular style={{ fontSize: 15, fontWeight: "800", color: colors.ink }}>
                {formatDay(monday).slice(0, 5)} – {formatDay(addDays(monday, 6)).slice(0, 5)}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                haptics.selection();
                setMonday((m) => addDays(m, 7));
                setSelectedDate(null);
              }}
              style={[st.iconCircle, { borderColor: colors.line }]}
            >
              <ChevronRight size={18} color={colors.ink} />
            </Pressable>
          </ProCard>

          <WeekStrip
            monday={monday}
            today={today}
            marked={marked}
            selectedDate={selectedDate}
            onSelectDate={(d) => setSelectedDate((cur) => (cur === d ? null : d))}
          />

          {selectedDate && (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: colors.muted }}>
                {formatDay(selectedDate)}
              </Text>
              <ProButton
                size="sm"
                variant="ghost"
                label={t.mobileTeacher.allDays}
                onPress={() => setSelectedDate(null)}
              />
            </View>
          )}
        </>
      )}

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
      ) : tab === "lessons" ? (
        filteredSessions.length === 0 ? (
          <ProCard style={{ alignItems: "center", padding: 24, gap: 6 }}>
            <CalendarDays size={28} color={colors.muted} />
            <Text style={{ color: colors.muted, fontWeight: "700" }}>
              {t.mobileTeacher.noLessonsWeek}
            </Text>
          </ProCard>
        ) : (
          filteredSessions.map((s) => (
            <SwipeableRow
              key={s.id ?? `${s.slotId}:${s.slotDate}`}
              actionLabel={s.cancelled ? t.mobileTeacher.restoreLesson : t.mobileTeacher.cancelLesson}
              actionIcon={s.cancelled ? RotateCcw : X}
              actionTone={s.cancelled ? "primary" : "danger"}
              onAction={() => void toggleCancel(s)}
            >
              <AnimatedPressable haptic="light" onPress={() => openEdit(s)}>
                <ProCard style={[st.row, s.cancelled && { opacity: 0.65 }]}>
                  <View style={[st.dateBox, { backgroundColor: colors["primary-soft"] }]}>
                    <Text tabular style={{ fontSize: 16, fontWeight: "800", color: colors["primary-dark"] }}>
                      {s.date.slice(8)}
                    </Text>
                    <Text style={{ fontSize: 11, fontWeight: "700", color: colors["primary-dark"] }}>
                      {s.date.slice(5, 7)}
                    </Text>
                  </View>
                  <Avatar name={s.studentName} size={36} />
                  <View style={{ flex: 1 }}>
                    <Text style={[st.name, { color: colors.ink }]}>{s.studentName}</Text>
                    <Text tabular style={{ fontSize: 13, color: colors.muted }}>
                      {timeRange(s)} · {s.plan || t.schedule.noPlan}
                    </Text>
                  </View>
                  {s.cancelled && <Badge label={t.schedule.off} tone="muted" />}
                </ProCard>
              </AnimatedPressable>
            </SwipeableRow>
          ))
        )
      ) : (data?.schedule.exams ?? []).length === 0 ? (
        <ProCard style={{ alignItems: "center", padding: 24, gap: 6 }}>
          <GraduationCap size={28} color={colors.muted} />
          <Text style={{ color: colors.muted, fontWeight: "700" }}>{t.schedule.noExams}</Text>
        </ProCard>
      ) : (
        (data?.schedule.exams ?? []).map((e) => (
          <ProCard key={e.id} style={st.row}>
            <View style={[st.dateBox, { backgroundColor: colors["accent-soft"] }]}>
              <Text tabular style={{ fontSize: 16, fontWeight: "800", color: colors["accent-dark"] }}>
                {daysBetween(today, e.date)}
              </Text>
              <Text style={{ fontSize: 10, fontWeight: "700", color: colors["accent-dark"] }}>
                {t.teacher.days}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[st.name, { color: colors.ink }]}>{e.title}</Text>
              <Text style={{ fontSize: 13, color: colors.muted }}>
                {e.studentName} · {formatDay(e.date)}
              </Text>
              {e.focus ? (
                <Text style={{ fontSize: 13, color: colors.ink, marginTop: 2 }}>{e.focus}</Text>
              ) : null}
            </View>
          </ProCard>
        ))
      )}

      <BottomSheet
        visible={!!editing}
        title={editing ? `${t.mobileTeacher.editLesson} · ${editing.studentName}` : ""}
        onClose={() => setEditing(null)}
      >
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <FormField label="Giờ bắt đầu (HH:MM)" value={editStart} onChangeText={setEditStart} />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Thời lượng (phút)"
              value={editDuration}
              onChangeText={setEditDuration}
              keyboardType="number-pad"
            />
          </View>
        </View>
        <FormField
          label="Học phí buổi này (VND)"
          value={editFee}
          onChangeText={setEditFee}
          keyboardType="number-pad"
        />
        <FormField label="Nội dung / ghi chú buổi học" value={editPlan} onChangeText={setEditPlan} multiline />
        <ProButton
          variant={editCancelled ? "secondary" : "danger"}
          icon={editCancelled ? RotateCcw : X}
          label={editCancelled ? t.mobileTeacher.restoreLesson : t.mobileTeacher.cancelLesson}
          onPress={() => setEditCancelled((v) => !v)}
        />
        <ProButton label={t.mobileTeacher.save} loading={busy} onPress={() => void saveSession()} />
        {editing?.id && !editing.slotId && (
          <ProButton
            variant="ghost"
            icon={Trash2}
            label={t.mobileTeacher.delete}
            onPress={() => void deleteOneOff()}
          />
        )}
      </BottomSheet>

      <BottomSheet
        visible={addOpen}
        title={t.mobileTeacher.addSchedule}
        onClose={() => setAddOpen(false)}
      >
        <SegmentedControl
          options={[
            { value: "session", label: t.mobileTeacher.addOneOff },
            { value: "slot", label: t.mobileTeacher.addSlot },
            { value: "exam", label: t.mobileTeacher.addExam },
          ]}
          value={addKind}
          onChange={setAddKind}
        />
        <Text style={{ fontSize: 14, fontWeight: "700", color: colors.muted }}>Học sinh</Text>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {(data?.students ?? []).map((stu) => {
            const on = (studentId || data?.students[0]?.id) === stu.id;
            return (
              <Pressable
                key={stu.id}
                onPress={() => setStudentId(stu.id)}
                style={[
                  st.chip,
                  {
                    backgroundColor: on ? colors["primary-soft"] : surface.surface,
                    borderColor: on ? colors.primary : colors.line,
                  },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: "700", color: on ? colors["primary-dark"] : colors.ink }}>
                  {stu.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {addKind === "exam" && (
          <FormField label="Tên kỳ thi" value={newTitle} onChangeText={setNewTitle} placeholder="VD: Giữa kỳ 1" />
        )}
        <FormField
          label={addKind === "slot" ? "Bắt đầu từ ngày (YYYY-MM-DD)" : "Ngày (YYYY-MM-DD)"}
          value={newDate}
          onChangeText={setNewDate}
        />
        {addKind === "slot" && (
          <FormField
            label="Thứ (1 = T2 ... 7 = CN)"
            value={newWeekday}
            onChangeText={setNewWeekday}
            keyboardType="number-pad"
          />
        )}
        {addKind !== "exam" && (
          <>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <FormField label="Giờ (HH:MM)" value={newTime} onChangeText={setNewTime} />
              </View>
              <View style={{ flex: 1 }}>
                <FormField
                  label="Phút"
                  value={newDuration}
                  onChangeText={setNewDuration}
                  keyboardType="number-pad"
                />
              </View>
            </View>
            <FormField
              label="Học phí / buổi (VND)"
              value={newFee}
              onChangeText={setNewFee}
              keyboardType="number-pad"
            />
          </>
        )}
        <FormField
          label={addKind === "exam" ? "Trọng tâm ôn tập" : "Nội dung dự kiến"}
          value={newPlan}
          onChangeText={setNewPlan}
          multiline
        />
        <ProButton label={t.mobileTeacher.save} loading={busy} onPress={() => void handleAdd()} />
      </BottomSheet>
    </ProScreen>
  );
}

const st = StyleSheet.create({
  weekBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  dateBox: {
    width: 44,
    paddingVertical: 6,
    borderRadius: 12,
    alignItems: "center",
  },
  name: { fontSize: 15, fontWeight: "800" },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
});
