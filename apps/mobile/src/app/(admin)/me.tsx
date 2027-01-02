import { router } from "expo-router";
import { View } from "react-native";
import { ArrowLeftRight, BookOpen, LogOut, Sparkles } from "../../components/icons";
import {
  Avatar,
  MenuRow,
  ProButton,
  ProCard,
  ProScreen,
  ThemePicker,
} from "../../components/pro-ui";
import { Text } from "../../components/text";
import { t } from "../../lib/i18n";
import { useAppSession } from "../../lib/session";
import { useTheme } from "../../lib/theme";

export default function AdminMeScreen() {
  const { me, signOut, setAdminMode } = useAppSession();
  const { colors } = useTheme();

  return (
    <ProScreen title={t.nav.me} showWorkspaceBanner={false}>
      <ProCard style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Avatar name={me?.name ?? "A"} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 20, fontWeight: "800", color: colors.ink }}>
            {me?.name ?? t.loading}
          </Text>
          <Text style={{ fontSize: 14, color: colors.muted }}>
            {me ? `${t.roles[me.role]}${me.email ? ` · ${me.email}` : ""}` : ""}
          </Text>
        </View>
      </ProCard>

      <ProButton
        label={t.workspace.openTeacher}
        icon={ArrowLeftRight}
        onPress={() => setAdminMode("teacher")}
      />

      <ProCard style={{ paddingVertical: 6 }}>
        <MenuRow
          icon={BookOpen}
          label={t.adminPanel.curriculumTitle}
          onPress={() => router.push("/admin/curriculum")}
        />
        <View style={{ height: 1, backgroundColor: colors.line }} />
        <MenuRow
          icon={Sparkles}
          label={t.mobileTeacher.aiJobsTitle}
          onPress={() => router.push("/teacher/jobs")}
        />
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
