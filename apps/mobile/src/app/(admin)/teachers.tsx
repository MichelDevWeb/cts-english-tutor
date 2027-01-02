import { ApiError, type TeacherApprovalStatus, type TeacherSummary } from "@cts/shared";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Check, Pencil, Plus, X } from "../../components/icons";
import { AnimatedPressable, FadeInItem, SkeletonCard, useToast } from "../../components/motion";
import {
  Avatar,
  Badge,
  BottomSheet,
  FormField,
  ProButton,
  ProCard,
  ProScreen,
  SearchField,
  SegmentedControl,
} from "../../components/pro-ui";
import { Text } from "../../components/text";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

export default function AdminTeachersScreen() {
  const params = useLocalSearchParams<{ add?: string; status?: string }>();
  const { colors } = useTheme();
  const toast = useToast();
  const load = useCallback(() => api.listTeachers(), []);
  const { data, failed, refreshing, reload } = useLoad(load);

  const [statusTab, setStatusTab] = useState<TeacherApprovalStatus>(
    params.status === "pending" || params.status === "rejected" ? params.status : "approved",
  );
  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(params.add === "1");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [address, setAddress] = useState("");
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState<TeacherSummary | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editBankName, setEditBankName] = useState("");
  const [editBankNumber, setEditBankNumber] = useState("");
  const [editAddress, setEditAddress] = useState("");
  const [editPassword, setEditPassword] = useState("");
  const [rejectReason, setRejectReason] = useState("");

  useEffect(() => {
    if (params.add === "1") setCreateOpen(true);
    if (params.status === "pending" || params.status === "rejected" || params.status === "approved") {
      setStatusTab(params.status);
    }
  }, [params.add, params.status]);

  const counts = useMemo(() => {
    const list = data?.teachers ?? [];
    return {
      pending: list.filter((x) => x.status === "pending").length,
      approved: list.filter((x) => x.status === "approved").length,
      rejected: list.filter((x) => x.status === "rejected").length,
    };
  }, [data?.teachers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = (data?.teachers ?? []).filter((x) => x.status === statusTab);
    if (!q) return list;
    return list.filter(
      (teacher) =>
        teacher.name.toLowerCase().includes(q) ||
        (teacher.email ?? "").toLowerCase().includes(q) ||
        (teacher.phone ?? "").includes(q),
    );
  }, [data?.teachers, statusTab, query]);

  async function handleCreate() {
    if (!name.trim() || !email.trim() || password.length < 8) {
      toast.show(t.adminPanel.saveFailed, "error");
      return;
    }
    setBusy(true);
    try {
      await api.createTeacher({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: phone.trim() || undefined,
        bankName: bankName.trim() || undefined,
        bankAccountNumber: bankAccountNumber.trim() || undefined,
        address: address.trim() || undefined,
      });
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setBankName("");
      setBankAccountNumber("");
      setAddress("");
      setCreateOpen(false);
      await reload();
      toast.show(t.adminPanel.created, "success");
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "";
      toast.show(
        code === "email_taken" ? t.adminPanel.emailTaken : t.adminPanel.saveFailed,
        "error",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleUpdate() {
    if (!editing) return;
    if (editPassword && editPassword.length < 8) {
      toast.show(t.adminPanel.resetHint, "error");
      return;
    }
    setBusy(true);
    try {
      await api.updateTeacher(editing.id, {
        name: editName.trim() || undefined,
        password: editPassword || undefined,
        phone: editPhone.trim() || null,
        bankName: editBankName.trim() || null,
        bankAccountNumber: editBankNumber.trim() || null,
        address: editAddress.trim() || null,
      });
      setEditing(null);
      setEditPassword("");
      await reload();
      toast.show(t.adminPanel.updated, "success");
    } catch {
      toast.show(t.adminPanel.saveFailed, "error");
    } finally {
      setBusy(false);
    }
  }

  async function handleReview(decision: "approve" | "reject") {
    if (!editing) return;
    setBusy(true);
    try {
      await api.reviewTeacher(editing.id, {
        decision,
        reason: decision === "reject" ? rejectReason.trim() || undefined : undefined,
      });
      setEditing(null);
      setRejectReason("");
      await reload();
      toast.show(
        decision === "approve" ? t.teacherProfile.approvedToast : t.teacherProfile.rejectedToast,
        decision === "approve" ? "success" : "info",
      );
    } catch {
      toast.show(t.adminPanel.saveFailed, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <ProScreen
      title={t.adminPanel.teachersTitle}
      showWorkspaceBanner={false}
      refreshing={refreshing}
      onRefresh={() => void reload()}
      headerRight={
        <ProButton
          size="sm"
          icon={Plus}
          label={t.adminPanel.addTeacher}
          onPress={() => setCreateOpen(true)}
        />
      }
    >
      <SegmentedControl
        options={[
          { value: "pending", label: t.teacherProfile.statusPending, count: counts.pending },
          { value: "approved", label: t.teacherProfile.statusApproved, count: counts.approved },
          { value: "rejected", label: t.teacherProfile.statusRejected, count: counts.rejected },
        ]}
        value={statusTab}
        onChange={setStatusTab}
      />

      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder={t.adminPanel.searchTeachers}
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
      ) : filtered.length === 0 ? (
        <ProCard style={{ alignItems: "center", padding: 24 }}>
          <Text style={{ color: colors.muted, fontWeight: "700" }}>{t.adminPanel.noTeachers}</Text>
        </ProCard>
      ) : (
        filtered.map((teacher, idx) => (
          <FadeInItem key={teacher.id} index={idx}>
            <AnimatedPressable
              haptic="light"
              onPress={() => {
                setEditing(teacher);
                setEditName(teacher.name);
                setEditPhone(teacher.phone ?? "");
                setEditBankName(teacher.bankName ?? "");
                setEditBankNumber(teacher.bankAccountNumber ?? "");
                setEditAddress(teacher.address ?? "");
                setEditPassword("");
                setRejectReason(teacher.rejectionReason ?? "");
              }}
            >
              <ProCard style={st.row}>
                <Avatar name={teacher.name} image={teacher.image} size={42} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[st.name, { color: colors.ink }]}>{teacher.name}</Text>
                  <Text style={{ fontSize: 13, color: colors.muted }} numberOfLines={1}>
                    {teacher.email}
                    {teacher.phone ? ` · ${teacher.phone}` : ""}
                  </Text>
                </View>
                <Badge
                  label={
                    teacher.status === "pending"
                      ? t.teacherProfile.statusPending
                      : teacher.status === "rejected"
                        ? t.teacherProfile.statusRejected
                        : `${teacher.studentCount} ${t.adminPanel.studentCountSuffix}`
                  }
                  tone={
                    teacher.status === "pending"
                      ? "accent"
                      : teacher.status === "rejected"
                        ? "danger"
                        : "primary"
                  }
                />
                <Pencil size={16} color={colors.muted} />
              </ProCard>
            </AnimatedPressable>
          </FadeInItem>
        ))
      )}

      <BottomSheet
        visible={createOpen}
        title={t.adminPanel.addTeacher}
        onClose={() => setCreateOpen(false)}
      >
        <FormField label={`${t.adminPanel.teacherName} *`} value={name} onChangeText={setName} />
        <FormField
          label={`${t.adminPanel.teacherEmail} *`}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormField
          label={t.teacherProfile.phone}
          value={phone}
          onChangeText={setPhone}
          keyboardType="phone-pad"
        />
        <FormField
          label={`${t.adminPanel.teacherPassword} *`}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder={t.adminPanel.resetHint}
        />
        <FormField label={t.teacherProfile.bankName} value={bankName} onChangeText={setBankName} />
        <FormField
          label={t.teacherProfile.bankAccountNumber}
          value={bankAccountNumber}
          onChangeText={setBankAccountNumber}
          keyboardType="number-pad"
        />
        <FormField label={t.teacherProfile.address} value={address} onChangeText={setAddress} />
        <ProButton
          label={t.adminPanel.create}
          loading={busy}
          onPress={() => void handleCreate()}
        />
      </BottomSheet>

      <BottomSheet
        visible={!!editing}
        title={editing ? `${editing.name}` : ""}
        onClose={() => setEditing(null)}
      >
        {editing && (
          <>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <Avatar name={editing.name} image={editing.image} size={48} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, color: colors.muted }}>{editing.email}</Text>
                {editing.gradeLevels.length > 0 && (
                  <Text style={{ fontSize: 12, color: colors.muted }}>
                    {t.teacherProfile.gradeLevels}: {editing.gradeLevels.join(", ")}
                  </Text>
                )}
              </View>
            </View>
            {editing.bio ? (
              <Text style={{ fontSize: 13, color: colors.ink }}>{editing.bio}</Text>
            ) : null}

            {editing.status !== "approved" && (
              <ProCard style={{ gap: 10, backgroundColor: colors.canvas }}>
                <FormField
                  label={t.teacherProfile.rejectReasonHint}
                  value={rejectReason}
                  onChangeText={setRejectReason}
                />
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <ProButton
                    label={t.teacherProfile.approve}
                    icon={Check}
                    loading={busy}
                    onPress={() => void handleReview("approve")}
                    style={{ flex: 1 }}
                  />
                  <ProButton
                    label={t.teacherProfile.reject}
                    icon={X}
                    variant="danger"
                    loading={busy}
                    onPress={() => void handleReview("reject")}
                    style={{ flex: 1 }}
                  />
                </View>
              </ProCard>
            )}

            <FormField label={t.adminPanel.teacherName} value={editName} onChangeText={setEditName} />
            <FormField
              label={t.teacherProfile.phone}
              value={editPhone}
              onChangeText={setEditPhone}
              keyboardType="phone-pad"
            />
            <FormField
              label={t.teacherProfile.bankName}
              value={editBankName}
              onChangeText={setEditBankName}
            />
            <FormField
              label={t.teacherProfile.bankAccountNumber}
              value={editBankNumber}
              onChangeText={setEditBankNumber}
              keyboardType="number-pad"
            />
            <FormField
              label={t.teacherProfile.address}
              value={editAddress}
              onChangeText={setEditAddress}
            />
            <FormField
              label={t.adminPanel.newPasswordOptional}
              value={editPassword}
              onChangeText={setEditPassword}
              secureTextEntry
              placeholder={t.adminPanel.resetHint}
            />
            <ProButton label={t.adminPanel.save} loading={busy} onPress={() => void handleUpdate()} />
          </>
        )}
      </BottomSheet>
    </ProScreen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontSize: 16, fontWeight: "800" },
});
