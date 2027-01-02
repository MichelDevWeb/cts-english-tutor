import { splitAssignments } from "@cts/shared";
import { useState } from "react";
import { AssignmentCard } from "../../components/assignment-card";
import { LoadState } from "../../components/load-state";
import { FadeInItem } from "../../components/motion";
import { SegmentedControl } from "../../components/pro-ui";
import { EmptyState, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { useLoad } from "../../lib/use-load";

const load = async () => splitAssignments((await api.myAssignments()).assignments);

/** Bài tập: what is left to do, and the submitted ones (their result opens from here). */
export default function StudentAssignmentsScreen() {
  const { data, failed, refreshing, reload } = useLoad(load);
  const [tab, setTab] = useState<"todo" | "done">("todo");
  const todo = data?.first ? [data.first, ...data.rest] : [];
  const shown = tab === "done" ? (data?.done ?? []) : todo;
  return (
    <Screen title={t.nav.assignments} refreshing={refreshing} onRefresh={() => void reload()}>
      {!data ? (
        <LoadState failed={failed} onRetry={() => void reload()} />
      ) : (
        <>
          <SegmentedControl
            options={[
              { value: "todo", label: t.student.todoTab, count: todo.length },
              { value: "done", label: t.student.doneTab, count: data.done.length },
            ]}
            value={tab}
            onChange={setTab}
          />
          {shown.length === 0 ? (
            <EmptyState text={tab === "done" ? t.student.noneDone : t.student.assignments} />
          ) : (
            shown.map((a, idx) => (
              <FadeInItem key={a.id} index={idx}>
                <AssignmentCard assignment={a} />
              </FadeInItem>
            ))
          )}
        </>
      )}
    </Screen>
  );
}
