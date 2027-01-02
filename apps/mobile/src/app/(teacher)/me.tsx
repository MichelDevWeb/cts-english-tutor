import { router } from "expo-router";
import { useCallback } from "react";
import { View } from "react-native";
import {
  ArrowLeftRight,
  BookOpen,
  LogOut,
  PenLine,
  Sparkles,
  UserRound,
} from "../../components/icons";
import {
  Avatar,
  MenuRow,
  ProButton,
  ProCard,
  ProScreen,
  ThemePicker,
} from "../../components/pro-ui";
import { Text } from "../../components/text";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useAppSession } from "../../lib/session";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

export default function TeacherMeScreen() {
  const { me, signOut, isAdminInTeacherMode, setAdminMode } = useAppSession();
  const { colors } = useTheme();
  const load = useCallback(() => api.classResults(), []);
  const { data } = useLoad(load);
  const pending =
    data?.students.reduce((sum, s) => sum + s.toGrade.reduce((n, g) => n + g.answers, 0), 0) ?? 0;

  return (
    <ProScreen title={t.nav.me} showWorkspaceBanner={false}>
      <ProCard style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Avatar name={me?.name ?? "?"} image={me?.image} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 20, fontWeight: "800", color: colors.ink }}>
            {me?.name ?? t.loading}
          </Text>
          <Text style={{ fontSize: 14, color: colors.muted }}>
            {me ? `${t.roles[me.role]}${me.email ? ` · ${me.email}` : ""}` : ""}
          </Text>
        </View>
      </ProCard>

      <ProCard style={{ paddingVertical: 6 }}>
        <MenuRow
          icon={UserRound}
          label={t.teacherProfile.profileTitle}
          onPress={() => router.push("/teacher/profile")}
        />
        <View style={{ height: 1, backgroundColor: colors.line }} />
        <MenuRow
          icon={PenLine}
          label={t.nav.grading}
          tone={pending > 0 ? "accent" : "primary"}
          badge={pending > 0 ? String(pending) : undefined}
          onPress={() => router.push("/teacher/grading")}
        />
        <View style={{ height: 1, backgroundColor: colors.line }} />
        <MenuRow
          icon={Sparkles}
          label={t.mobileTeacher.aiJobsTitle}
          onPress={() => router.push("/teacher/jobs")}
        />
        <View style={{ height: 1, backgroundColor: colors.line }} />
        <MenuRow
          icon={BookOpen}
          label={t.adminPanel.curriculumTitle}
          onPress={() => router.push("/admin/curriculum")}
        />
        {isAdminInTeacherMode && (
          <>
            <View style={{ height: 1, backgroundColor: colors.line }} />
            <MenuRow
              icon={ArrowLeftRight}
              label={t.workspace.backToAdmin}
              tone="accent"
              onPress={() => setAdminMode("admin")}
            />
          </>
        )}
      </ProCard>

      <ProCard>
        <ThemePicker />
      </ProCard>

      <ProButton
        label={t.signOut}
        variant="secondary"
        icon={LogOut}
        onPress={() => void signOut()}
      />
    </ProScreen>
  );
}
