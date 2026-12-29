import { isOverdue, type MyAssignmentView } from "@cts/shared";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text } from "react-native";
import { api } from "../lib/api";
import { t } from "../lib/i18n";
import { colors, EmptyState } from "./ui";

/** The student's assignments as large cards; reloads when the tab is shown and on pull. */
export function AssignmentList({
  filter,
  emptyEmoji,
  emptyText,
}: {
  filter: (a: MyAssignmentView) => boolean;
  emptyEmoji: string;
  emptyText: string;
}) {
  const [items, setItems] = useState<MyAssignmentView[] | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const { assignments } = await api.myAssignments();
      setItems(assignments.filter(filter));
    } catch {
      setItems((prev) => prev ?? []);
    }
  }, [filter]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  if (items === null) return null;
  if (items.length === 0) return <EmptyState emoji={emptyEmoji} text={emptyText} />;
  return (
    <FlatList
      data={items}
      keyExtractor={(a) => a.id}
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }}
      contentContainerStyle={{ gap: 12 }}
      renderItem={({ item }) => {
        const finished = item.status === "submitted" || item.status === "graded";
        const late = !finished && isOverdue(item.dueAt);
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => router.push(`/assignment/${item.id}`)}
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}
          >
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.detail}>
              {item.questionCount} {t.learn.questionsCount}
              {item.dueAt
                ? ` · ${t.learn.due} ${new Date(item.dueAt).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}`
                : ""}
            </Text>
            <Text style={[styles.status, late && { color: colors.danger }]}>
              {late ? t.learn.overdue : t.sets.statuses[item.status]}
              {item.scoreTen !== null ? ` · ${item.scoreTen} ${t.learn.points}` : ""}
            </Text>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 88,
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: colors.border,
    padding: 16,
    gap: 4,
  },
  title: { fontSize: 22, fontWeight: "800", color: colors.text },
  detail: { fontSize: 17, color: colors.muted },
  status: { fontSize: 17, fontWeight: "700", color: colors.primary },
});
