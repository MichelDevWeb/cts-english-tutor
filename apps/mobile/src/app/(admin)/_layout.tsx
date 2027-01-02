import { Tabs } from "expo-router";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  GraduationCap,
  ShieldCheck,
  UserRound,
  Users,
  type LucideIcon,
} from "../../components/icons";
import { haptics } from "../../lib/haptics";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";

function TabIconView({ Icon, focused }: { Icon: LucideIcon; focused: boolean }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: 52,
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

export default function AdminTabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const { colors, surface, isDark } = useTheme();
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
          fontSize: 12,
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
        options={{ title: t.nav.adminHome, tabBarIcon: makeIcon(ShieldCheck) }}
      />
      <Tabs.Screen
        name="teachers"
        options={{ title: t.adminPanel.teachersTab, tabBarIcon: makeIcon(GraduationCap) }}
      />
      <Tabs.Screen
        name="operations"
        options={{ title: t.adminPanel.operationsTab, tabBarIcon: makeIcon(Users) }}
      />
      <Tabs.Screen name="me" options={{ title: t.nav.me, tabBarIcon: makeIcon(UserRound) }} />
    </Tabs>
  );
}
