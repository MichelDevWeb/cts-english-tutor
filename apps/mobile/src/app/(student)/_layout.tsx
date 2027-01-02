import { Tabs } from "expo-router";
import { Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  CalendarDays,
  ClipboardList,
  Layers,
  Sun,
  UserRound,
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
        width: 56,
        height: 32,
        borderRadius: 16,
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: focused ? colors["primary-soft"] : "transparent",
      }}
    >
      <Icon size={24} color={focused ? colors["primary-dark"] : colors.muted} />
    </View>
  );
}

function makeIcon(Icon: LucideIcon) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return <TabIconView Icon={Icon} focused={focused} />;
  };
}

export default function StudentTabsLayout() {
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
          fontSize: 13,
          lineHeight: 20,
          marginTop: 2,
        },
        tabBarIconStyle: { width: 56, height: 32 },
        tabBarStyle: {
          height: 80 + bottom,
          paddingTop: 6,
          paddingBottom: 8 + bottom,
          borderTopColor: colors.line,
          backgroundColor: surface.tabBar,
          elevation: isDark ? 0 : 8,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.nav.studentHome, tabBarIcon: makeIcon(Sun) }} />
      <Tabs.Screen
        name="schedule"
        options={{ title: t.nav.mySchedule, tabBarIcon: makeIcon(CalendarDays) }}
      />
      <Tabs.Screen
        name="assignments"
        options={{ title: t.nav.assignments, tabBarIcon: makeIcon(ClipboardList) }}
      />
      <Tabs.Screen name="review" options={{ title: t.nav.review, tabBarIcon: makeIcon(Layers) }} />
      <Tabs.Screen name="me" options={{ title: t.nav.me, tabBarIcon: makeIcon(UserRound) }} />
    </Tabs>
  );
}
