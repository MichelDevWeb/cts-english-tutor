import {
  addMonths,
  ApiError,
  formatDay,
  formatMonth,
  formatScore,
  formatVnd,
  noticeMessage,
  tuitionBalance,
  vietnamToday,
  type InviteSummary,
  type StudentProgressRow,
  type StudentSummary,
  type TuitionStudent,
} from "@cts/shared";
import * as Clipboard from "expo-clipboard";
import { router } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { Pressable, Share, StyleSheet, View } from "react-native";
import { api } from "../lib/api";
import { haptics } from "../lib/haptics";
import { t } from "../lib/i18n";
import { useAppSession } from "../lib/session";
import { getStoredItem, setStoredItem } from "../lib/storage";
import { useTheme } from "../lib/theme";
import { useLoad } from "../lib/use-load";
import {
  Banknote,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  KeyRound,
  Share2,
  Undo2,
  UserPlus,
} from "./icons";
import { CurrencyField, formatVndInput, parseVndInput } from "./input-fields";
import { AnimatedPressable, FadeInItem, SkeletonCard, useToast } from "./motion";
import {
  Avatar,
  Badge,
  BottomSheet,
  FormField,
  ProButton,
  ProCard,
  SearchField,
  SegmentedControl,
  SwipeableRow,
} from "./pro-ui";
import { Text } from "./text";

function gradeFromId(gradeId: string): string {
  const n = gradeId.replace("grade:", "");
  return `${t.mobileTeacher.gradeLabel} ${n}`;
}

export function StudentsTuitionPanel({
  segment,
  onSegmentChange,
  canCreateStudent = true,
  studentsLabel,
  tuitionLabel,
}: {
  segment: "students" | "tuition";
  onSegmentChange: (next: "students" | "tuition") => void;
  canCreateStudent?: boolean;
  studentsLabel?: string;
  tuitionLabel?: string;
}) {
  return (
    <View style={{ gap: 12 }}>
      <SegmentedControl
        options={[
          { value: "students", label: studentsLabel ?? t.mobileTeacher.studentsSegment },
          { value: "tuition", label: tuitionLabel ?? t.mobileTeacher.tuitionSegment },
        ]}
        value={segment}
        onChange={onSegmentChange}
      />
      {segment === "students" ? (
        <StudentsView canCreate={canCreateStudent} />
      ) : (
        <TuitionView />
      )}
    </View>
  );
}

function StudentsView({ canCreate }: { canCreate: boolean }) {
  const { colors } = useTheme();
  const toast = useToast();
  const load = useCallback(async () => {
    const [{ students }, { students: results }] = await Promise.all([
      api.listStudents(),
      api.classResults(),
    ]);
    return { students, results };
  }, []);
  const { data, failed, reload } = useLoad(load);
  const [query, setQuery] = useState("");

  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [grade, setGrade] = useState("6");
  const [busy, setBusy] = useState(false);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteGrade, setInviteGrade] = useState("6");
  const [invites, setInvites] = useState<InviteSummary[]>([]);
  const [inviteBusy, setInviteBusy] = useState(false);

  const progressMap = useMemo(() => {
    const map = new Map<string, StudentProgressRow>();
    for (const r of data?.results ?? []) map.set(r.studentId, r);
    return map;
  }, [data?.results]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.students ?? [];
    if (!q) return list;
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        (s.username ?? "").toLowerCase().includes(q) ||
        s.gradeId.includes(q),
    );
  }, [data?.students, query]);

  async function openInvites() {
    setInviteOpen(true);
    try {
      const res = await api.listInvites();
      setInvites(res.invites);
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    }
  }

  async function handleCreateStudent() {
    const gradeLevel = Number(grade);
    if (!name.trim() || !username.trim() || password.length < 8 || gradeLevel < 1 || gradeLevel > 12) {
      toast.show(t.adminPanel.saveFailed, "error");
      return;
    }
    setBusy(true);
    try {
      await api.createStudent({
        name: name.trim(),
        username: username.trim().toLowerCase(),
        password,
        gradeLevel,
      });
      setName("");
      setUsername("");
      setPassword("");
      setCreateOpen(false);
      await reload();
      toast.show(t.mobileTeacher.saved, "success");
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.show(
        code === "username_taken" ? "Tên đăng nhập đã tồn tại." : t.mobileTeacher.errorGeneric,
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateInvite() {
    const gradeLevel = Number(inviteGrade);
    if (gradeLevel < 1 || gradeLevel > 12) {
      toast.show(t.adminPanel.saveFailed, "error");
      return;
    }
    setInviteBusy(true);
    try {
      const inv = await api.createInvite({ gradeLevel });
      const res = await api.listInvites();
      setInvites(res.invites);
      toast.show(`${t.mobileTeacher.invites}: ${inv.code}`, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setInviteBusy(false);
    }
  }

  async function shareInvite(code: string, gradeLevel: number) {
    haptics.light();
    await Share.share({
      message: `Mã mời tham gia lớp Tiếng Anh (${t.mobileTeacher.gradeLabel} ${gradeLevel}): ${code}`,
    });
  }

  async function copyInvite(code: string) {
    await Clipboard.setStringAsync(code);
    toast.show(t.mobileTeacher.copied, "success");
  }

  if (!data && !failed) {
    return (
      <View style={{ gap: 10 }}>
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </View>
    );
  }
  if (failed && !data) {
    return (
      <ProCard style={{ gap: 10, alignItems: "center" }}>
        <Text style={{ color: colors.muted }}>{t.play.loadFailed}</Text>
        <ProButton label={t.mobileTeacher.retry} onPress={() => void reload()} />
      </ProCard>
    );
  }

  return (
    <View style={{ gap: 10 }}>
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder={t.mobileTeacher.searchStudents}
      />
      {canCreate && (
        <View style={{ flexDirection: "row", gap: 8 }}>
          <ProButton
            label={t.mobileTeacher.addStudent}
            icon={UserPlus}
            onPress={() => setCreateOpen(true)}
            style={{ flex: 1 }}
          />
          <ProButton
            label={t.mobileTeacher.invites}
            icon={KeyRound}
            variant="secondary"
            onPress={() => void openInvites()}
            style={{ flex: 1 }}
          />
        </View>
      )}

      {filtered.length === 0 ? (
        <ProCard style={{ alignItems: "center", padding: 24 }}>
          <Text style={{ color: colors.muted, fontWeight: "700" }}>{t.teacher.noStudents}</Text>
        </ProCard>
      ) : (
        filtered.map((s: StudentSummary, idx) => {
          const prog = progressMap.get(s.id);
          const pendingCount = prog?.toGrade.reduce((n, g) => n + g.answers, 0) ?? 0;
          return (
            <FadeInItem key={s.id} index={idx}>
              <AnimatedPressable
                haptic="light"
                onPress={() => router.push(`/teacher/student/${s.id}`)}
              >
                <ProCard style={st.studentRow}>
                  <Avatar name={s.name} size={42} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[st.name, { color: colors.ink }]} numberOfLines={1}>
                      {s.name}
                    </Text>
                    <Text style={[st.meta, { color: colors.muted }]}>
                      {gradeFromId(s.gradeId)}
                      {s.username ? ` · @${s.username}` : ""}
                    </Text>
                    {pendingCount > 0 && (
                      <Badge
                        label={`${pendingCount} ${t.teacher.answersWaiting}`}
                        tone="accent"
                      />
                    )}
                  </View>
                  <View style={{ alignItems: "flex-end", gap: 2 }}>
                    {prog?.averageTen !== null && prog?.averageTen !== undefined ? (
                      <Text tabular style={[st.score, { color: colors["primary-dark"] }]}>
                        {formatScore(prog.averageTen)}
                      </Text>
                    ) : null}
                    <ChevronRight size={18} color={colors.muted} />
                  </View>
                </ProCard>
              </AnimatedPressable>
            </FadeInItem>
          );
        })
      )}

      <BottomSheet
        visible={createOpen}
        title={t.mobileTeacher.addStudent}
        onClose={() => setCreateOpen(false)}
      >
        <FormField label="Họ và tên" value={name} onChangeText={setName} />
        <FormField
          label="Tên đăng nhập (a-z, 0-9, ., _)"
          value={username}
          onChangeText={setUsername}
          autoCapitalize="none"
        />
        <FormField
          label="Mật khẩu (tối thiểu 8 ký tự)"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />
        <FormField
          label={t.mobileTeacher.gradeLabel}
          value={grade}
          onChangeText={setGrade}
          keyboardType="number-pad"
          placeholder="1-12"
        />
        <ProButton
          label={t.mobileTeacher.addStudent}
          loading={busy}
          onPress={() => void handleCreateStudent()}
        />
      </BottomSheet>

      <BottomSheet
        visible={inviteOpen}
        title={t.mobileTeacher.invites}
        onClose={() => setInviteOpen(false)}
      >
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}>
          <View style={{ flex: 1 }}>
            <FormField
              label={t.mobileTeacher.gradeLabel}
              value={inviteGrade}
              onChangeText={setInviteGrade}
              keyboardType="number-pad"
            />
          </View>
          <ProButton
            label={t.mobileTeacher.createInvite}
            loading={inviteBusy}
            onPress={() => void handleCreateInvite()}
          />
        </View>
        <Text style={{ fontSize: 13, fontWeight: "700", color: colors.muted, marginTop: 4 }}>
          {t.mobileTeacher.recentInvites}
        </Text>
        {invites.length === 0 ? (
          <Text style={{ color: colors.muted }}>Chưa có mã mời nào.</Text>
        ) : (
          invites.map((inv) => {
            const expired = new Date(inv.expiresAt) < new Date();
            return (
              <ProCard key={inv.id} style={st.inviteCard}>
                <View style={{ flex: 1 }}>
                  <Text tabular style={[st.code, { color: colors.ink }]}>
                    {inv.code}
                  </Text>
                  <Text style={[st.meta, { color: colors.muted }]}>
                    {t.mobileTeacher.gradeLabel} {inv.gradeLevel}
                  </Text>
                </View>
                <Badge
                  label={
                    inv.usedAt
                      ? t.mobileTeacher.inviteUsed
                      : expired
                        ? t.mobileTeacher.inviteExpired
                        : t.mobileTeacher.inviteActive
                  }
                  tone={inv.usedAt ? "muted" : expired ? "danger" : "primary"}
                />
                {!inv.usedAt && !expired && (
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <Pressable
                      onPress={() => void copyInvite(inv.code)}
                      accessibilityLabel={t.mobileTeacher.copyCode}
                      style={[st.iconCircle, { borderColor: colors.line }]}
                    >
                      <Copy size={16} color={colors.ink} />
                    </Pressable>
                    <Pressable
                      onPress={() => void shareInvite(inv.code, inv.gradeLevel)}
                      accessibilityLabel={t.mobileTeacher.shareCode}
                      style={[st.iconCircle, { borderColor: colors.line }]}
                    >
                      <Share2 size={16} color={colors.primary} />
                    </Pressable>
                  </View>
                )}
              </ProCard>
            );
          })
        )}
      </BottomSheet>
    </View>
  );
}

function TuitionView() {
  const { colors, surface } = useTheme();
  const { me } = useAppSession();
  const toast = useToast();
  const [month, setMonth] = useState(() => vietnamToday().slice(0, 7));
  const [onlyOwing, setOnlyOwing] = useState(false);

  const load = useCallback(() => api.tuition(month), [month]);
  const { data, failed, reload } = useLoad(load);

  const [shareStudent, setShareStudent] = useState<TuitionStudent | null>(null);
  const paymentKey = `cts-payment-info:${me?.id ?? "anon"}`;
  const [paymentInfo, setPaymentInfo] = useState(() => getStoredItem(paymentKey) ?? "");

  // If teacher hasn't saved custom paymentInfo locally yet, pre-fill from teacher profile bank details.
  const loadProfile = useCallback(async () => {
    if (paymentInfo.trim()) return null;
    try {
      const prof = await api.getTeacherProfile();
      const line = [prof.bankName, prof.bankAccountNumber, prof.bankAccountHolder]
        .filter(Boolean)
        .join(" - ");
      if (line) {
        setPaymentInfo(line);
        setStoredItem(paymentKey, line);
      }
      return prof;
    } catch {
      return null;
    }
  }, [paymentInfo, paymentKey]);
  useLoad(loadProfile);

  const [payStudent, setPayStudent] = useState<TuitionStudent | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [payNote, setPayNote] = useState("");
  const [payBusy, setPayBusy] = useState(false);

  const all = data?.students ?? [];
  const rows = all.map((s) => ({ student: s, ...tuitionBalance(s) }));
  const owing = rows.filter((r) => r.due > 0);
  const received = all.reduce((n, s) => n + (s.payment?.amount ?? 0), 0);
  const toCollect = owing.reduce((n, r) => n + r.due, 0);
  const shown = onlyOwing ? owing : rows;

  async function quickMarkPaid(s: TuitionStudent, due: number) {
    try {
      const amount = (s.payment?.amount ?? 0) + due;
      await api.savePayment(s.studentId, month, {
        amount,
        paidOn: vietnamToday(),
        note: s.payment?.note ?? "",
      });
      await reload();
      toast.show(`${t.mobileTeacher.markPaid}: ${s.studentName}`, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    }
  }

  async function undoPayment(s: TuitionStudent) {
    try {
      await api.deletePayment(s.studentId, month);
      await reload();
      toast.show(`${t.mobileTeacher.markUnpaid}: ${s.studentName}`, "info");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    }
  }

  async function saveManualPayment() {
    if (!payStudent) return;
    const amount = parseVndInput(payAmount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.show(t.adminPanel.saveFailed, "error");
      return;
    }
    setPayBusy(true);
    try {
      await api.savePayment(payStudent.studentId, month, {
        amount,
        paidOn: vietnamToday(),
        note: payNote.trim(),
      });
      setPayStudent(null);
      await reload();
      toast.show(t.mobileTeacher.saved, "success");
    } catch {
      toast.show(t.mobileTeacher.errorGeneric, "error");
    } finally {
      setPayBusy(false);
    }
  }

  function buildNotice(student: TuitionStudent): string {
    const sessions = (data?.sessions ?? []).filter((x) => x.studentId === student.studentId);
    return noticeMessage(student, sessions, month, paymentInfo, t.tuition);
  }

  async function shareNotice(student: TuitionStudent) {
    setStoredItem(paymentKey, paymentInfo);
    haptics.light();
    await Share.share({ message: buildNotice(student) });
  }

  async function copyNotice(student: TuitionStudent) {
    setStoredItem(paymentKey, paymentInfo);
    await Clipboard.setStringAsync(buildNotice(student));
    toast.show(t.mobileTeacher.copied, "success");
  }

  return (
    <View style={{ gap: 10 }}>
      <ProCard style={st.monthBar}>
        <Pressable
          accessibilityLabel={t.tuition.previousMonth}
          onPress={() => {
            haptics.selection();
            setMonth((m) => addMonths(m, -1));
          }}
          style={[st.iconCircle, { borderColor: colors.line }]}
        >
          <ChevronLeft size={18} color={colors.ink} />
        </Pressable>
        <Text tabular style={[st.monthTitle, { color: colors.ink }]}>
          {t.tuition.month} {formatMonth(month)}
        </Text>
        <Pressable
          accessibilityLabel={t.tuition.nextMonth}
          onPress={() => {
            haptics.selection();
            setMonth((m) => addMonths(m, 1));
          }}
          style={[st.iconCircle, { borderColor: colors.line }]}
        >
          <ChevronRight size={18} color={colors.ink} />
        </Pressable>
      </ProCard>

      {!data && !failed ? (
        <SkeletonCard />
      ) : failed && !data ? (
        <ProCard style={{ gap: 10, alignItems: "center" }}>
          <Text style={{ color: colors.muted }}>{t.play.loadFailed}</Text>
          <ProButton label={t.mobileTeacher.retry} onPress={() => void reload()} />
        </ProCard>
      ) : (
        <>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <ProCard style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.muted }}>
                {t.tuition.paidThisMonth}
              </Text>
              <Text tabular style={{ fontSize: 19, fontWeight: "800", color: colors["primary-dark"] }}>
                {formatVnd(received)}
              </Text>
            </ProCard>
            <ProCard style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: colors.muted }}>
                {t.tuition.dueWithEarlier}
              </Text>
              <Text
                tabular
                style={{
                  fontSize: 19,
                  fontWeight: "800",
                  color: toCollect > 0 ? colors.danger : colors.ink,
                }}
              >
                {formatVnd(toCollect)}
              </Text>
            </ProCard>
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            {[
              { on: false, label: `${t.tuition.everyone} (${all.length})` },
              { on: true, label: `${t.tuition.owing} (${owing.length})` },
            ].map((pill) => {
              const active = onlyOwing === pill.on;
              return (
                <Pressable
                  key={pill.label}
                  onPress={() => {
                    haptics.selection();
                    setOnlyOwing(pill.on);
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
                    {pill.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {shown.length === 0 ? (
            <ProCard style={{ alignItems: "center", padding: 24 }}>
              <Text style={{ color: colors.muted, fontWeight: "700" }}>{t.tuition.empty}</Text>
            </ProCard>
          ) : (
            shown.map(({ student: s, due }) => {
              const paid = due <= 0;
              return (
                <SwipeableRow
                  key={s.studentId}
                  actionLabel={paid ? t.mobileTeacher.markUnpaid : t.mobileTeacher.markPaid}
                  actionIcon={paid ? Undo2 : Check}
                  actionTone={paid ? "accent" : "primary"}
                  onAction={() =>
                    void (paid && s.payment ? undoPayment(s) : quickMarkPaid(s, Math.max(0, due)))
                  }
                >
                  <ProCard style={{ gap: 10 }}>
                    <View style={st.studentRow}>
                      <Avatar name={s.studentName} size={38} />
                      <View style={{ flex: 1 }}>
                        <Text style={[st.name, { color: colors.ink }]}>{s.studentName}</Text>
                        <Text tabular style={[st.meta, { color: colors.muted }]}>
                          {s.sessions} buổi · {formatVnd(s.total)}
                        </Text>
                      </View>
                      <Badge
                        label={paid ? t.mobileTeacher.markPaid : formatVnd(due)}
                        tone={paid ? "primary" : "danger"}
                      />
                    </View>
                    <View style={{ flexDirection: "row", gap: 8 }}>
                      <ProButton
                        size="sm"
                        variant={paid ? "secondary" : "primary"}
                        icon={paid ? Banknote : Check}
                        label={paid ? "Sửa khoản thu" : t.mobileTeacher.markPaid}
                        onPress={() => {
                          setPayStudent(s);
                          setPayAmount(formatVndInput(String(s.payment?.amount ?? Math.max(0, due))));
                          setPayNote(s.payment?.note ?? "");
                        }}
                        style={{ flex: 1 }}
                      />
                      <ProButton
                        size="sm"
                        variant="secondary"
                        icon={Share2}
                        label={t.mobileTeacher.shareNotice}
                        onPress={() => setShareStudent(s)}
                        style={{ flex: 1 }}
                      />
                    </View>
                  </ProCard>
                </SwipeableRow>
              );
            })
          )}
        </>
      )}

      <BottomSheet
        visible={!!payStudent}
        title={payStudent ? `${payStudent.studentName} · ${formatMonth(month)}` : ""}
        onClose={() => setPayStudent(null)}
      >
        <CurrencyField
          label="Số tiền đã đóng"
          value={payAmount}
          onChangeText={setPayAmount}
        />
        <FormField label="Ghi chú riêng (không gửi phụ huynh)" value={payNote} onChangeText={setPayNote} />
        <ProButton
          label={t.mobileTeacher.save}
          loading={payBusy}
          onPress={() => void saveManualPayment()}
        />
        {payStudent?.payment && (
          <ProButton
            label={t.mobileTeacher.markUnpaid}
            variant="danger"
            onPress={() => {
              const target = payStudent;
              setPayStudent(null);
              void undoPayment(target);
            }}
          />
        )}
      </BottomSheet>

      <BottomSheet
        visible={!!shareStudent}
        title={shareStudent ? `${t.mobileTeacher.shareNotice} · ${shareStudent.studentName}` : ""}
        onClose={() => setShareStudent(null)}
      >
        <FormField
          label={t.mobileTeacher.paymentInfo}
          value={paymentInfo}
          onChangeText={(v) => {
            setPaymentInfo(v);
            setStoredItem(paymentKey, v);
          }}
          placeholder={t.mobileTeacher.paymentInfoHint}
          multiline
        />
        {shareStudent && (
          <ProCard style={{ backgroundColor: colors.canvas }}>
            <Text style={{ fontSize: 14, lineHeight: 20, color: colors.ink }}>
              {buildNotice(shareStudent)}
            </Text>
          </ProCard>
        )}
        {shareStudent && (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <ProButton
              label={t.mobileTeacher.shareNotice}
              icon={Share2}
              onPress={() => void shareNotice(shareStudent)}
              style={{ flex: 1 }}
            />
            <ProButton
              label={t.tuition.copyMessage}
              icon={Copy}
              variant="secondary"
              onPress={() => void copyNotice(shareStudent)}
              style={{ flex: 1 }}
            />
          </View>
        )}
        {shareStudent?.payment && (
          <Text style={{ fontSize: 12, color: colors.muted }}>
            {t.tuition.noticePaidOn}: {formatDay(shareStudent.payment.paidOn)}
          </Text>
        )}
      </BottomSheet>
    </View>
  );
}

const st = StyleSheet.create({
  studentRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontSize: 16, fontWeight: "800" },
  meta: { fontSize: 13 },
  score: { fontSize: 18, fontWeight: "800" },
  inviteCard: { flexDirection: "row", alignItems: "center", gap: 10 },
  code: { fontSize: 17, fontWeight: "800", letterSpacing: 1 },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  monthBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  monthTitle: { fontSize: 17, fontWeight: "800" },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
});
