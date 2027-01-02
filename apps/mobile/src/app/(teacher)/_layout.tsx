import { router, Tabs } from "expo-router";
import { useEffect } from "react";
import { BackHandler, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CalendarDays,
  FolderOpen,
  LayoutDashboard,
  UserRound,
  Users,
  type LucideIcon,
} from "../../components/icons";
import { haptics } from "../../lib/haptics";
import { t } from "../../lib/i18n";
import { useAppSession } from "../../lib/session";
import { useTheme } from "../../lib/theme";

function TabIconView({ Icon, focused }: { Icon: LucideIcon; focused: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 48,
        height: 28,
        borderRadius: 14,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: focused ? colors["primary-soft"] : "transparent",
      }}
    >
      <Icon size={21} color={focused ? colors["primary-dark"] : colors.muted} />
    </View>
  );
}

function makeIcon(Icon: LucideIcon) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return <TabIconView Icon={Icon} focused={focused} />;
  };
}

export default function TeacherTabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const { colors, surface, isDark } = useTheme();
  const { isAdminInTeacherMode, setAdminMode } = useAppSession();

  // On Android, pressing hardware Back on a root teacher tab returns an Admin to Admin mode.
  useEffect(() => {
    if (Platform.OS !== "android" || !isAdminInTeacherMode) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (router.canGoBack()) return false;
      haptics.selection();
      setAdminMode("admin");
      return true;
    });
    return () => sub.remove();
  }, [isAdminInTeacherMode, setAdminMode]);

  return (
    <Tabs
      screenListeners={{ tabPress: () => haptics.selection() }}
      screenOptions={{
        headerShown: false,
        tabBarHideOnKeyboard: Platform.OS === "android",
        tabBarAllowFontScaling: false,
        tabBarActiveTintColor: colors["primary-dark"],
        tabBarInactiveTintColor: colors.muted,
        tabBarLabelStyle: {
          fontFamily: "Nunito_700Bold",
          fontSize: 11.5,
          lineHeight: 16,
          marginTop: 2,
        },
        tabBarStyle: {
          height: 66 + bottom,
          paddingTop: 6,
          paddingBottom: 6 + bottom,
          borderTopColor: colors.line,
          backgroundColor: surface.tabBar,
          elevation: isDark ? 0 : 8,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t.nav.teacherHome, tabBarIcon: makeIcon(LayoutDashboard) }}
      />
      <Tabs.Screen
        name="schedule"
        options={{ title: t.nav.tabSchedule, tabBarIcon: makeIcon(CalendarDays) }}
      />
      <Tabs.Screen
        name="students"
        options={{ title: t.nav.students, tabBarIcon: makeIcon(Users) }}
      />
      <Tabs.Screen
        name="materials"
        options={{ title: t.mobileTeacher.materialsTab, tabBarIcon: makeIcon(FolderOpen) }}
      />
      <Tabs.Screen name="me" options={{ title: t.nav.me, tabBarIcon: makeIcon(UserRound) }} />
    </Tabs>
  );
}
