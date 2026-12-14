import { StatusBar } from "expo-status-bar";
import { StyleSheet, Text, View } from "react-native";
import { roleSchema } from "@cts/shared";

// Placeholder screen for task T0.1. Expo Router, sign-in and the
// Hôm nay / Bài tập / Ôn tập / Tôi tabs arrive in task T0.5.
export default function App() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>CTS English Tutor</Text>
      <Text style={styles.subtitle}>Vai trò hỗ trợ: {roleSchema.options.join(", ")}</Text>
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  title: { fontSize: 28, fontWeight: "600" },
  subtitle: { marginTop: 8, fontSize: 16, color: "#475569" },
});
