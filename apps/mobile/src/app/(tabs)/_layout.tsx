import { Tabs } from "expo-router";
import {
  CalendarDays,
  ClipboardList,
  Layers,
  Sun,
  UserRound,
  type LucideIcon,
} from "../../components/icons";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors } from "../../components/ui";
import { t } from "../../lib/i18n";

function icon(Icon: LucideIcon) {
  return function TabIcon({ focused }: { focused: boolean }) {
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
  };
}

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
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
          backgroundColor: "#fff",
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.nav.studentHome, tabBarIcon: icon(Sun) }} />
      <Tabs.Screen
        name="schedule"
        options={{ title: t.nav.mySchedule, tabBarIcon: icon(CalendarDays) }}
      />
      <Tabs.Screen
        name="assignments"
        options={{ title: t.nav.assignments, tabBarIcon: icon(ClipboardList) }}
      />
      <Tabs.Screen name="review" options={{ title: t.nav.review, tabBarIcon: icon(Layers) }} />
      <Tabs.Screen name="me" options={{ title: t.nav.me, tabBarIcon: icon(UserRound) }} />
    </Tabs>
  );
}
