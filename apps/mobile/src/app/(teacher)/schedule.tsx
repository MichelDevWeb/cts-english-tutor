import {
  addDays,
  addMonths,
  daysBetween,
  formatDay,
  formatMonth,
  formatVnd,
  isoWeekday,
  mondayOf,
  monthRange,
  timeRange,
  vietnamToday,
  type ExamView,
  type SessionAttendance,
  type SessionView,
  type SlotView,
} from "@cts/shared";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from "../../components/icons";
import {
  CurrencyField,
  DateField,
  formatVndInput,
  parseVndInput,
  TimeField,
} from "../../components/input-fields";
import { AnimatedPressable, SkeletonCard, useToast } from "../../components/motion";
import {
  Avatar,
  Badge,
  BottomSheet,
  FormField,
  ProButton,
  ProCard,
  ProScreen,
  SectionHeader,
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

const WEEK_SHORT = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const ATTENDANCE_OPTIONS: { value: SessionAttendance; label: string }[] = [
  { value: "scheduled", label: t.scheduleV2.attendanceScheduled },
  { value: "present", label: t.scheduleV2.attendancePresent },
  { value: "late", label: t.scheduleV2.attendanceLate },
  { value: "absent", label: t.scheduleV2.attendanceAbsent },
];

function parseMinute(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function minuteToHhMm(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
}

export default function TeacherScheduleScreen() {
  const params = useLocalSearchParams<{ studentId?: string; add?: string }>();
  const { colors, surface } = useTheme();
  const toast = useToast();
  const today = vietnamToday();

  const [tab, setTab] = useState<"month" | "week" | "exams">("month");
  const [month, setMonth] = useState(() => today.slice(0, 7));
  const [monday, setMonday] = useState(() => mondayOf(today));
  const [selectedDate, setSelectedDate] = useState<string>(today);

  // Load whole visible range (either month grid or week).
  const range = useMemo(() => {
    if (tab === "month") {
      const { from, to } = monthRange(month);
      return { from, to };
    }
    return { from: monday, to: addDays(monday, 6) };
  }, [tab, month, monday]);

  const load = useCallback(async () => {
    const [schedule, { students }] = await Promise.all([
      api.teacherSchedule(range),
      api.listStudents(),
    ]);
    return { schedule, students };
  }, [range]);
  const { data, failed, refreshing, reload } = useLoad(load);

  const [editing, setEditing] = useState<SessionView | null>(null);
  const [editDate, setEditDate] = useState(today);
  const [editPlan, setEditPlan] = useState("");
  const [editFee, setEditFee] = useState("");
  const [editStart, setEditStart] = useState("18:00");
  const [editDuration, setEditDuration] = useState("90");
  const [editCancelled, setEditCancelled] = useState(false);
  const [editAttendance, setEditAttendance] = useState<SessionAttendance>("scheduled");
  const [busy, setBusy] = useState(false);

  const [addOpen, setAddOpen] = useState(params.add === "1");
  const [addKind, setAddKind] = useState<"session" | "slot" | "exam">("session");
  const [studentId, setStudentId] = useState(params.studentId ?? "");
  const [newDate, setNewDate] = useState(today);
  const [newWeekday, setNewWeekday] = useState(isoWeekday(today));
  const [newTime, setNewTime] = useState("18:00");
  const [newDuration, setNewDuration] = useState("90");
  const [newFee, setNewFee] = useState("200.000");
  const [newTitle, setNewTitle] = useState("");
  const [newPlan, setNewPlan] = useState("");

  const [editingSlot, setEditingSlot] = useState<SlotView | null>(null);
  const [slotWeekday, setSlotWeekday] = useState(1);
  const [slotTime, setSlotTime] = useState("18:00");
  const [slotDuration, setSlotDuration] = useState("90");
  const [slotFee, setSlotFee] = useState("200.000");
  const [slotFrom, setSlotFrom] = useState(today);

  const [editingExam, setEditingExam] = useState<ExamView | null>(null);
  const [examTitle, setExamTitle] = useState("");
  const [examDate, setExamDate] = useState(today);
  const [examFocus, setExamFocus] = useState("");

  function openEdit(s: SessionView) {
    setEditing(s);
    setEditDate(s.date);
    setEditPlan(s.plan);
    setEditFee(formatVndInput(String(s.fee)));
    setEditStart(minuteToHhMm(s.startMinute));
    setEditDuration(String(s.durationMinutes));
    setEditCancelled(s.cancelled);
    setEditAttendance(s.attendance ?? "scheduled");
  }

  async function saveSession() {
    if (!editing) return;
    const startMinute = parseMinute(editStart);
    const durationMinutes = Number(editDuration);
    const fee = parseVndInput(editFee);
    if (startMinute === null || durationMinutes < 15) {
      toast.show(t.adminPanel.saveFailed, "error");
      return;
    }
    setBusy(true);
    try {
      await api.saveSession(editing, {
        date: editDate,
        startMinute,
        durationMinutes,
        fee,
        plan: editPlan.trim(),
        cancelled: editCancelled,
        attendance: editAttendance,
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

  async function quickAttendance(s: SessionView, attendance: SessionAttendance) {
    try {
      await api.saveSession(s, {
        date: s.date,
        startMinute: s.startMinute,
        durationMinutes: s.durationMinutes,
        fee: s.fee,
        plan: s.plan,
        cancelled: false,
        attendance,
      });
      await reload();
      haptics.success();
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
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
        attendance: !s.cancelled ? "absent" : "scheduled",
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
          date: newDate,
          focus: newPlan.trim(),
        });
      } else {
        const startMinute = parseMinute(newTime);
        const durationMinutes = Number(newDuration);
        const fee = parseVndInput(newFee);
        if (startMinute === null || durationMinutes < 15) {
          toast.show(t.adminPanel.saveFailed, "error");
          setBusy(false);
          return;
        }
        if (addKind === "slot") {
          await api.createSlot({
            studentId: sid,
            weekday: newWeekday,
            startMinute,
            durationMinutes,
            fee,
            startsOn: newDate,
          });
        } else {
          await api.createSession({
            studentId: sid,
            date: newDate,
            startMinute,
            durationMinutes,
            fee,
            plan: newPlan.trim(),
            cancelled: false,
            attendance: "scheduled",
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

  async function saveSlotEdit() {
    if (!editingSlot) return;
    const startMinute = parseMinute(slotTime);
    const durationMinutes = Number(slotDuration);
    const fee = parseVndInput(slotFee);
    if (startMinute === null || durationMinutes < 15) {
      toast.show(t.adminPanel.saveFailed, "error");
      return;
    }
    setBusy(true);
    try {
      await api.updateSlot(editingSlot.id, {
        weekday: slotWeekday,
        startMinute,
        durationMinutes,
        fee,
        from: slotFrom,
      });
      setEditingSlot(null);
      await reload();
      toast.show(t.mobileTeacher.saved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  async function stopSlot() {
    if (!editingSlot) return;
    setBusy(true);
    try {
      await api.stopSlot(editingSlot.id, slotFrom);
      setEditingSlot(null);
      await reload();
      toast.show(t.mobileTeacher.deleted, "info");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  async function saveExamEdit() {
    if (!editingExam || !examTitle.trim()) return;
    setBusy(true);
    try {
      await api.saveExam(editingExam.id, {
        title: examTitle.trim(),
        date: examDate,
        focus: examFocus.trim(),
      });
      setEditingExam(null);
      await reload();
      toast.show(t.mobileTeacher.saved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  async function removeExam() {
    if (!editingExam) return;
    setBusy(true);
    try {
      await api.deleteExam(editingExam.id);
      setEditingExam(null);
      await reload();
      toast.show(t.mobileTeacher.deleted, "info");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setBusy(false);
    }
  }

  const sessions = data?.schedule.sessions ?? [];
  const slots = data?.schedule.slots ?? [];
  const exams = data?.schedule.exams ?? [];

  // Map date -> lesson count for Monthly Calendar Grid.
  const countByDate = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      if (!s.cancelled) map.set(s.date, (map.get(s.date) ?? 0) + 1);
    }
    return map;
  }, [sessions]);

  const monthCells = useMemo(() => {
    const { from, to } = monthRange(month);
    const startPad = isoWeekday(from) - 1;
    const cells: (string | null)[] = Array(startPad).fill(null);
    for (let d = from; d <= to; d = addDays(d, 1)) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [month]);

  const shownSessions = useMemo(() => {
    if (tab === "month") return sessions.filter((s) => s.date === selectedDate);
    return sessions;
  }, [tab, sessions, selectedDate]);

  const markedWeek = new Set(sessions.filter((s) => !s.cancelled).map((s) => s.date));

  function renderSessionCard(s: SessionView) {
    const attColor =
      s.attendance === "present"
        ? "primary"
        : s.attendance === "absent"
          ? "danger"
          : s.attendance === "late"
            ? "accent"
            : "muted";
    const attLabel =
      s.attendance === "present"
        ? t.scheduleV2.attendancePresent
        : s.attendance === "absent"
          ? t.scheduleV2.attendanceAbsent
          : s.attendance === "late"
            ? t.scheduleV2.attendanceLate
            : t.scheduleV2.attendanceScheduled;

    return (
      <SwipeableRow
        key={s.id ?? `${s.slotId}:${s.slotDate}`}
        actionLabel={s.cancelled ? t.mobileTeacher.restoreLesson : t.mobileTeacher.cancelLesson}
        actionIcon={s.cancelled ? RotateCcw : X}
        actionTone={s.cancelled ? "primary" : "danger"}
        onAction={() => void toggleCancel(s)}
      >
        <ProCard style={[{ gap: 10 }, s.cancelled && { opacity: 0.65 }]}>
          <AnimatedPressable haptic="light" onPress={() => openEdit(s)} style={st.row}>
            <View style={[st.dateBox, { backgroundColor: colors["primary-soft"] }]}>
              <Text tabular style={{ fontSize: 15, fontWeight: "800", color: colors["primary-dark"] }}>
                {s.date.slice(8)}
              </Text>
              <Text tabular style={{ fontSize: 11, fontWeight: "700", color: colors["primary-dark"] }}>
                {s.date.slice(5, 7)}
              </Text>
            </View>
            <Avatar name={s.studentName} size={36} />
            <View style={{ flex: 1 }}>
              <Text style={[st.name, { color: colors.ink }]}>{s.studentName}</Text>
              <Text tabular style={{ fontSize: 13, color: colors.muted }}>
                {timeRange(s)} · {formatVnd(s.fee)}
              </Text>
              {s.plan ? (
                <Text style={{ fontSize: 12, color: colors.muted }} numberOfLines={1}>
                  {s.plan}
                </Text>
              ) : null}
            </View>
            <Badge label={s.cancelled ? t.schedule.off : attLabel} tone={s.cancelled ? "muted" : attColor} />
          </AnimatedPressable>
          {!s.cancelled && (
            <View style={{ flexDirection: "row", gap: 6 }}>
              {(["present", "late", "absent"] as const).map((status) => {
                const active = s.attendance === status;
                const label =
                  status === "present"
                    ? t.scheduleV2.attendancePresent
                    : status === "late"
                      ? t.scheduleV2.attendanceLate
                      : t.scheduleV2.attendanceAbsent;
                return (
                  <Pressable
                    key={status}
                    onPress={() => void quickAttendance(s, status)}
                    style={[
                      st.attChip,
                      {
                        backgroundColor: active ? colors["primary-soft"] : surface.surfaceSubtle,
                        borderColor: active ? colors.primary : colors.line,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "700",
                        color: active ? colors["primary-dark"] : colors.muted,
                      }}
                    >
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}
        </ProCard>
      </SwipeableRow>
    );
  }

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
            setNewDate(selectedDate || today);
            setAddOpen(true);
          }}
        />
      }
    >
      <SegmentedControl
        options={[
          { value: "month", label: t.scheduleV2.monthSegment },
          { value: "week", label: t.scheduleV2.weekSegment },
          { value: "exams", label: t.scheduleV2.examsSegment },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === "month" && (
        <ProCard style={{ gap: 10 }}>
          <View style={st.navRow}>
            <Pressable
              onPress={() => {
                haptics.selection();
                const prev = addMonths(month, -1);
                setMonth(prev);
                setSelectedDate(`${prev}-01`);
              }}
              style={[st.iconCircle, { borderColor: colors.line }]}
            >
              <ChevronLeft size={18} color={colors.ink} />
            </Pressable>
            <Text tabular style={{ fontSize: 16, fontWeight: "800", color: colors.ink }}>
              {t.tuition.month} {formatMonth(month)}
            </Text>
            <Pressable
              onPress={() => {
                haptics.selection();
                const next = addMonths(month, 1);
                setMonth(next);
                setSelectedDate(`${next}-01`);
              }}
              style={[st.iconCircle, { borderColor: colors.line }]}
            >
              <ChevronRight size={18} color={colors.ink} />
            </Pressable>
          </View>
          <View style={st.gridRow}>
            {WEEK_SHORT.map((w) => (
              <Text
                key={w}
                style={[st.calHead, { color: colors.muted }]}
              >
                {w}
              </Text>
            ))}
          </View>
          <View style={st.calGrid}>
            {monthCells.map((date, idx) => {
              if (!date) return <View key={`empty-${idx}`} style={st.calCell} />;
              const count = countByDate.get(date) ?? 0;
              const isSelected = date === selectedDate;
              const isToday = date === today;
              return (
                <Pressable
                  key={date}
                  onPress={() => {
                    haptics.selection();
                    setSelectedDate(date);
                  }}
                  style={[
                    st.calCell,
                    {
                      backgroundColor: isSelected
                        ? colors.primary
                        : isToday
                          ? colors["primary-soft"]
                          : "transparent",
                      borderRadius: 12,
                    },
                  ]}
                >
                  <Text
                    tabular
                    style={{
                      fontSize: 14,
                      fontWeight: isSelected || isToday ? "800" : "700",
                      color: isSelected
                        ? surface.onPrimary
                        : isToday
                          ? colors["primary-dark"]
                          : colors.ink,
                    }}
                  >
                    {Number(date.slice(8))}
                  </Text>
                  {count > 0 && (
                    <View
                      style={[
                        st.calDot,
                        { backgroundColor: isSelected ? surface.onPrimary : colors.accent },
                      ]}
                    />
                  )}
                </Pressable>
              );
            })}
          </View>
        </ProCard>
      )}

      {tab === "week" && (
        <>
          <ProCard style={st.navRow}>
            <Pressable
              onPress={() => {
                haptics.selection();
                setMonday((m) => addDays(m, -7));
              }}
              style={[st.iconCircle, { borderColor: colors.line }]}
            >
              <ChevronLeft size={18} color={colors.ink} />
            </Pressable>
            <Pressable onPress={() => setMonday(mondayOf(today))}>
              <Text tabular style={{ fontSize: 15, fontWeight: "800", color: colors.ink }}>
                {formatDay(monday).slice(0, 5)} – {formatDay(addDays(monday, 6)).slice(0, 5)}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                haptics.selection();
                setMonday((m) => addDays(m, 7));
              }}
              style={[st.iconCircle, { borderColor: colors.line }]}
            >
              <ChevronRight size={18} color={colors.ink} />
            </Pressable>
          </ProCard>
          <WeekStrip monday={monday} today={today} marked={markedWeek} />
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
      ) : tab === "exams" ? (
        exams.length === 0 ? (
          <ProCard style={{ alignItems: "center", padding: 24, gap: 6 }}>
            <GraduationCap size={28} color={colors.muted} />
            <Text style={{ color: colors.muted, fontWeight: "700" }}>{t.schedule.noExams}</Text>
          </ProCard>
        ) : (
          exams.map((e) => (
            <AnimatedPressable
              key={e.id}
              haptic="light"
              onPress={() => {
                setEditingExam(e);
                setExamTitle(e.title);
                setExamDate(e.date);
                setExamFocus(e.focus);
              }}
            >
              <ProCard style={st.row}>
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
                    <Text style={{ fontSize: 12, color: colors.ink, marginTop: 2 }}>{e.focus}</Text>
                  ) : null}
                </View>
                <Pencil size={16} color={colors.muted} />
              </ProCard>
            </AnimatedPressable>
          ))
        )
      ) : (
        <>
          {tab === "month" && (
            <SectionHeader title={formatDay(selectedDate)} />
          )}
          {shownSessions.length === 0 ? (
            <ProCard style={{ alignItems: "center", padding: 22, gap: 6 }}>
              <CalendarDays size={26} color={colors.muted} />
              <Text style={{ color: colors.muted, fontWeight: "700" }}>
                {t.mobileTeacher.noLessonsWeek}
              </Text>
            </ProCard>
          ) : (
            shownSessions.map(renderSessionCard)
          )}

          {tab === "week" && (
            <>
              <SectionHeader title={t.scheduleV2.weeklySlotsTitle} />
              {slots.length === 0 ? (
                <ProCard>
                  <Text style={{ color: colors.muted }}>{t.scheduleV2.noSlots}</Text>
                </ProCard>
              ) : (
                slots.map((slot) => (
                  <AnimatedPressable
                    key={slot.id}
                    haptic="light"
                    onPress={() => {
                      setEditingSlot(slot);
                      setSlotWeekday(slot.weekday);
                      setSlotTime(minuteToHhMm(slot.startMinute));
                      setSlotDuration(String(slot.durationMinutes));
                      setSlotFee(formatVndInput(String(slot.fee)));
                      setSlotFrom(today > slot.startsOn ? today : slot.startsOn);
                    }}
                  >
                    <ProCard style={st.row}>
                      <View style={[st.dateBox, { backgroundColor: colors["accent-soft"] }]}>
                        <Text style={{ fontSize: 14, fontWeight: "800", color: colors["accent-dark"] }}>
                          {WEEK_SHORT[slot.weekday - 1]}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[st.name, { color: colors.ink }]}>{slot.studentName}</Text>
                        <Text tabular style={{ fontSize: 13, color: colors.muted }}>
                          {timeRange(slot)} · {formatVnd(slot.fee)}
                        </Text>
                      </View>
                      <Pencil size={16} color={colors.muted} />
                    </ProCard>
                  </AnimatedPressable>
                ))
              )}
            </>
          )}
        </>
      )}

      {/* Edit Session Sheet */}
      <BottomSheet
        visible={!!editing}
        title={editing ? `${t.mobileTeacher.editLesson} · ${editing.studentName}` : ""}
        onClose={() => setEditing(null)}
      >
        <DateField label={t.scheduleV2.selectDate} value={editDate} onChange={setEditDate} />
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <TimeField label="Giờ bắt đầu" value={editStart} onChange={setEditStart} />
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
        <CurrencyField label="Học phí buổi này" value={editFee} onChangeText={setEditFee} />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {ATTENDANCE_OPTIONS.map((opt) => {
            const on = editAttendance === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => setEditAttendance(opt.value)}
                style={[
                  st.chip,
                  {
                    backgroundColor: on ? colors["primary-soft"] : surface.surface,
                    borderColor: on ? colors.primary : colors.line,
                  },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: "700", color: on ? colors["primary-dark"] : colors.ink }}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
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

      {/* Add Session / Slot / Exam Sheet */}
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
        <DateField
          label={addKind === "slot" ? "Bắt đầu từ ngày" : "Ngày"}
          value={newDate}
          onChange={setNewDate}
        />
        {addKind === "slot" && (
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: colors.muted }}>Thứ trong tuần</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {WEEK_SHORT.map((label, i) => {
                const on = newWeekday === i + 1;
                return (
                  <Pressable
                    key={label}
                    onPress={() => setNewWeekday(i + 1)}
                    style={[
                      st.chip,
                      {
                        backgroundColor: on ? colors.primary : surface.surface,
                        borderColor: on ? colors.primary : colors.line,
                      },
                    ]}
                  >
                    <Text style={{ fontSize: 13, fontWeight: "800", color: on ? surface.onPrimary : colors.ink }}>
                      {label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        )}
        {addKind !== "exam" && (
          <>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <View style={{ flex: 1 }}>
                <TimeField label="Giờ bắt đầu" value={newTime} onChange={setNewTime} />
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
            <CurrencyField label="Học phí / buổi" value={newFee} onChangeText={setNewFee} />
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

      {/* Edit Slot Sheet */}
      <BottomSheet
        visible={!!editingSlot}
        title={editingSlot ? `${t.scheduleV2.editSlot} · ${editingSlot.studentName}` : ""}
        onClose={() => setEditingSlot(null)}
      >
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {WEEK_SHORT.map((label, i) => {
            const on = slotWeekday === i + 1;
            return (
              <Pressable
                key={label}
                onPress={() => setSlotWeekday(i + 1)}
                style={[
                  st.chip,
                  {
                    backgroundColor: on ? colors.primary : surface.surface,
                    borderColor: on ? colors.primary : colors.line,
                  },
                ]}
              >
                <Text style={{ fontSize: 13, fontWeight: "800", color: on ? surface.onPrimary : colors.ink }}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <TimeField label="Giờ bắt đầu" value={slotTime} onChange={setSlotTime} />
          </View>
          <View style={{ flex: 1 }}>
            <FormField
              label="Phút"
              value={slotDuration}
              onChangeText={setSlotDuration}
              keyboardType="number-pad"
            />
          </View>
        </View>
        <CurrencyField label="Học phí / buổi" value={slotFee} onChangeText={setSlotFee} />
        <DateField label="Áp dụng từ ngày" value={slotFrom} onChange={setSlotFrom} />
        <ProButton label={t.mobileTeacher.save} loading={busy} onPress={() => void saveSlotEdit()} />
        <ProButton
          label={t.scheduleV2.stopSlot}
          variant="danger"
          loading={busy}
          onPress={() => void stopSlot()}
        />
      </BottomSheet>

      {/* Edit Exam Sheet */}
      <BottomSheet
        visible={!!editingExam}
        title={t.scheduleV2.editExam}
        onClose={() => setEditingExam(null)}
      >
        <FormField label="Tên kỳ thi" value={examTitle} onChangeText={setExamTitle} />
        <DateField label="Ngày thi" value={examDate} onChange={setExamDate} />
        <FormField label="Trọng tâm ôn tập" value={examFocus} onChangeText={setExamFocus} multiline />
        <ProButton label={t.mobileTeacher.save} loading={busy} onPress={() => void saveExamEdit()} />
        <ProButton
          label={t.mobileTeacher.delete}
          variant="danger"
          loading={busy}
          onPress={() => void removeExam()}
        />
      </BottomSheet>
    </ProScreen>
  );
}

const st = StyleSheet.create({
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  gridRow: { flexDirection: "row" },
  calHead: {
    width: "14.285%",
    textAlign: "center",
    fontSize: 12,
    fontWeight: "800",
    paddingBottom: 4,
  },
  calGrid: { flexDirection: "row", flexWrap: "wrap" },
  calCell: {
    width: "14.285%",
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  calDot: { width: 6, height: 6, borderRadius: 3 },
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
  attChip: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
  },
});
