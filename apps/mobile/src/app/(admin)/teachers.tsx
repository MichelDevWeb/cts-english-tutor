import { ApiError, type TeacherSummary } from "@cts/shared";
import { useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Pencil, Plus } from "../../components/icons";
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
} from "../../components/pro-ui";
import { Text } from "../../components/text";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

export default function AdminTeachersScreen() {
  const params = useLocalSearchParams<{ add?: string }>();
  const { colors } = useTheme();
  const toast = useToast();
  const load = useCallback(() => api.listTeachers(), []);
  const { data, failed, refreshing, reload } = useLoad(load);

  const [query, setQuery] = useState("");
  const [createOpen, setCreateOpen] = useState(params.add === "1");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  const [editing, setEditing] = useState<TeacherSummary | null>(null);
  const [editName, setEditName] = useState("");
  const [editPassword, setEditPassword] = useState("");

  useEffect(() => {
    if (params.add === "1") setCreateOpen(true);
  }, [params.add]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.teachers ?? [];
    if (!q) return list;
    return list.filter(
      (teacher) =>
        teacher.name.toLowerCase().includes(q) || (teacher.email ?? "").toLowerCase().includes(q),
    );
  }, [data?.teachers, query]);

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
      });
      setName("");
      setEmail("");
      setPassword("");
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
    if (!editName.trim() && !editPassword) {
      toast.show(t.adminPanel.saveFailed, "error");
      return;
    }
    if (editPassword && editPassword.length < 8) {
      toast.show(t.adminPanel.resetHint, "error");
      return;
    }
    setBusy(true);
    try {
      await api.updateTeacher(editing.id, {
        name: editName.trim() || undefined,
        password: editPassword || undefined,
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
                setEditPassword("");
              }}
            >
              <ProCard style={st.row}>
                <Avatar name={teacher.name} size={42} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[st.name, { color: colors.ink }]}>{teacher.name}</Text>
                  <Text style={{ fontSize: 13, color: colors.muted }} numberOfLines={1}>
                    {teacher.email}
                  </Text>
                </View>
                <Badge
                  label={`${teacher.studentCount} ${t.adminPanel.studentCountSuffix}`}
                  tone="primary"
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
        <FormField label={t.adminPanel.teacherName} value={name} onChangeText={setName} />
        <FormField
          label={t.adminPanel.teacherEmail}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
        />
        <FormField
          label={t.adminPanel.teacherPassword}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder={t.adminPanel.resetHint}
        />
        <ProButton
          label={t.adminPanel.create}
          loading={busy}
          onPress={() => void handleCreate()}
        />
      </BottomSheet>

      <BottomSheet
        visible={!!editing}
        title={editing ? `${t.adminPanel.editTeacher} · ${editing.name}` : ""}
        onClose={() => setEditing(null)}
      >
        <Text style={{ fontSize: 13, color: colors.muted }}>{editing?.email}</Text>
        <FormField label={t.adminPanel.teacherName} value={editName} onChangeText={setEditName} />
        <FormField
          label={t.adminPanel.newPasswordOptional}
          value={editPassword}
          onChangeText={setEditPassword}
          secureTextEntry
          placeholder={t.adminPanel.resetHint}
        />
        <ProButton label={t.adminPanel.save} loading={busy} onPress={() => void handleUpdate()} />
      </BottomSheet>
    </ProScreen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  name: { fontSize: 16, fontWeight: "800" },
});
