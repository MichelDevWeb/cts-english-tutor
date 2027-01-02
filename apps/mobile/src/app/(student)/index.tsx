import {
  addDays,
  nextSession,
  splitAssignments,
  vietnamToday,
  type MyAssignmentView,
} from "@cts/shared";
import { AssignmentCard, NextAssignment } from "../../components/assignment-card";
import { LoadState } from "../../components/load-state";
import { FadeInItem } from "../../components/motion";
import { ExamCard, LessonCard } from "../../components/schedule";
import { EmptyState, Heading, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { authClient } from "../../lib/auth-client";
import { t } from "../../lib/i18n";
import { useLoad } from "../../lib/use-load";

const MAX_TODO = 4;

async function loadToday() {
  const today = vietnamToday();
  const [{ assignments }, schedule] = await Promise.all([
    api.myAssignments(),
    api.mySchedule({ from: today, to: addDays(today, 13) }),
  ]);
  return { today, assignments, schedule };
}

/** Hôm nay: one exercise to do now, then the rest, the next lesson and the next exam. */
export default function StudentTodayScreen() {
  const { data: session } = authClient.useSession();
  const { data, failed, refreshing, reload } = useLoad(loadToday);
  return (
    <Screen
      title={`${t.student.hello} ${session?.user.name ?? ""}!`}
      refreshing={refreshing}
      onRefresh={() => void reload()}
    >
      {data ? <Today {...data} /> : <LoadState failed={failed} onRetry={() => void reload()} />}
    </Screen>
  );
}

function Today({ today, assignments, schedule }: Awaited<ReturnType<typeof loadToday>>) {
  const { first, rest } = splitAssignments<MyAssignmentView>(assignments);
  const lesson = nextSession(schedule.sessions);
  const exam = schedule.exams.find((e) => e.date >= today);
  return (
    <>
      <FadeInItem index={0}>
        {first ? (
          <NextAssignment assignment={first} />
        ) : (
          <EmptyState pose="love" text={t.student.free} />
        )}
      </FadeInItem>
      {rest.length > 0 && <Heading>{t.student.todoTitle}</Heading>}
      {rest.slice(0, MAX_TODO).map((a, idx) => (
        <FadeInItem key={a.id} index={idx + 1}>
          <AssignmentCard assignment={a} />
        </FadeInItem>
      ))}
      {lesson && (
        <FadeInItem index={3}>
          <Heading>{t.schedule.myUpcoming}</Heading>
          <LessonCard session={lesson} today={today} />
        </FadeInItem>
      )}
      {exam && (
        <FadeInItem index={4}>
          <ExamCard exam={exam} today={today} />
        </FadeInItem>
      )}
    </>
  );
}
