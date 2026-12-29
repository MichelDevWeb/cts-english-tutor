import { Tabs } from "expo-router";
import { Text } from "react-native";
import { colors } from "../../components/ui";
import { t } from "../../lib/i18n";

/** Emoji icons: readable for young children without extra icon libraries. */
function icon(emoji: string) {
  return function TabIcon({ focused }: { focused: boolean }) {
    return <Text style={{ fontSize: 26, opacity: focused ? 1 : 0.5 }}>{emoji}</Text>;
  };
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerTitleStyle: { fontSize: 22, fontWeight: "700" },
        tabBarActiveTintColor: colors.primary,
        tabBarLabelStyle: { fontSize: 14, fontWeight: "600" },
        tabBarStyle: { height: 72, paddingTop: 6, paddingBottom: 8 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.nav.studentHome, tabBarIcon: icon("☀️") }} />
      <Tabs.Screen name="schedule" options={{ title: t.nav.mySchedule, tabBarIcon: icon("📅") }} />
      <Tabs.Screen
        name="assignments"
        options={{ title: t.nav.assignments, tabBarIcon: icon("📝") }}
      />
      <Tabs.Screen name="review" options={{ title: t.nav.review, tabBarIcon: icon("🔁") }} />
      <Tabs.Screen name="me" options={{ title: t.nav.me, tabBarIcon: icon("🙂") }} />
    </Tabs>
  );
}
