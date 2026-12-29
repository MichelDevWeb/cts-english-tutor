import { splitAssignments } from "@cts/shared";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { AssignmentCard } from "../../components/assignment-card";
import { LoadState } from "../../components/load-state";
import { Text } from "../../components/text";
import { colors, EmptyState, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useLoad } from "../../lib/use-load";

const load = async () => splitAssignments((await api.myAssignments()).assignments);

/** Bài tập: what is left to do, and the submitted ones (their result opens from here). */
export default function AssignmentsScreen() {
  const { data, failed, refreshing, reload } = useLoad(load);
  const [showDone, setShowDone] = useState(false);
  const todo = data?.first ? [data.first, ...data.rest] : [];
  const shown = showDone ? (data?.done ?? []) : todo;
  return (
    <Screen title={t.nav.assignments} refreshing={refreshing} onRefresh={() => void reload()}>
      {!data ? (
        <LoadState failed={failed} onRetry={() => void reload()} />
      ) : (
        <>
          <View accessibilityRole="tablist" style={s.tabs}>
            {[
              { done: false, label: `${t.student.todoTab} (${todo.length})` },
              { done: true, label: `${t.student.doneTab} (${data.done.length})` },
            ].map((tab) => {
              const on = tab.done === showDone;
              return (
                <Pressable
                  key={tab.label}
                  accessibilityRole="tab"
                  aria-selected={on}
                  onPress={() => setShowDone(tab.done)}
                  style={[s.tab, on && { backgroundColor: "#fff" }]}
                >
                  <Text style={[s.tabText, on && { color: colors["primary-dark"] }]}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {shown.length === 0 ? (
            <EmptyState text={showDone ? t.student.noneDone : t.student.assignments} />
          ) : (
            shown.map((a) => <AssignmentCard key={a.id} assignment={a} />)
          )}
        </>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  tabs: { flexDirection: "row", padding: 4, borderRadius: 30, backgroundColor: "#E2E8F0" },
  tab: {
    flex: 1,
    minHeight: 48,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  tabText: { fontSize: 17, fontWeight: "800", color: "#334155" },
});
