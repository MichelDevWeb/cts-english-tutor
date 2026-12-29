import {
  formatDay,
  formatScore,
  isOverdue,
  vietnamToday,
  type MyAssignmentView,
} from "@cts/shared";
import { router } from "expo-router";
import { ChevronRight, Play } from "./icons";
import { Pressable, StyleSheet, View } from "react-native";
import { t } from "../lib/i18n";
import { Mascot } from "./mascot";
import { SkillTile } from "./skill";
import { Text } from "./text";
import { BigButton, cardStyle, colors, ProgressBar } from "./ui";

const open = (a: MyAssignmentView) => router.push(`/assignment/${a.id}`);

function questionCount(a: MyAssignmentView): string {
  const done = a.status === "in_progress" ? `${a.answered}/` : "";
  return `${done}${a.questionCount} ${t.learn.questionsCount}`;
}

/** One assignment as a large card that opens the player or the result. */
export function AssignmentCard({ assignment: a }: { assignment: MyAssignmentView }) {
  const finished = a.status === "submitted" || a.status === "graded";
  const late = !finished && isOverdue(a.dueAt);
  const due =
    !finished && a.dueAt
      ? ` · ${t.learn.due} ${formatDay(vietnamToday(new Date(a.dueAt))).slice(0, 5)}`
      : "";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => open(a)}
      style={({ pressed }) => [cardStyle, s.card, pressed && { opacity: 0.85 }]}
    >
      <SkillTile skill={a.skill} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={s.title}>{a.title}</Text>
        <Text style={s.detail}>
          {questionCount(a)}
          {due}
        </Text>
        {late && <Text style={[s.note, { color: colors.danger }]}>{t.learn.overdue}</Text>}
        {a.status === "submitted" && (
          // The score is not final until the teacher has graded the open answers.
          <Text style={[s.note, { color: colors["accent-dark"] }]}>{t.play.pending}</Text>
        )}
      </View>
      {a.status === "graded" && a.scoreTen !== null ? (
        <View style={{ alignItems: "center" }}>
          <Text style={s.score}>{formatScore(a.scoreTen)}</Text>
          <Text style={s.detail}>{t.learn.points}</Text>
        </View>
      ) : (
        <ChevronRight size={26} color={colors.primary} />
      )}
    </Pressable>
  );
}

/** The one exercise to do now, on teal. */
export function NextAssignment({ assignment: a }: { assignment: MyAssignmentView }) {
  const started = a.status === "in_progress";
  return (
    <View style={s.hero}>
      <View style={{ flex: 1, gap: 10 }}>
        <View>
          <Text style={s.heroHint}>{started ? t.student.resumeTitle : t.student.nextTitle}</Text>
          <Text style={s.heroTitle}>{a.title}</Text>
        </View>
        {started && <ProgressBar dark value={a.answered / a.questionCount} />}
        <Text style={s.heroCount}>{questionCount(a)}</Text>
        <View style={{ alignSelf: "flex-start" }}>
          <BigButton
            variant="accent"
            icon={Play}
            label={started ? t.play.resume : t.play.start}
            onPress={() => open(a)}
          />
        </View>
      </View>
      <View style={s.heroCapy}>
        <Mascot pose="cheer" size={92} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { minHeight: 84, flexDirection: "row", alignItems: "center", gap: 14 },
  title: { fontSize: 19, lineHeight: 25, fontWeight: "800", color: colors.ink },
  detail: { fontSize: 16, color: colors.muted },
  note: { fontSize: 16, fontWeight: "800" },
  score: { fontSize: 26, lineHeight: 32, fontWeight: "800", color: colors["primary-dark"] },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 24,
    padding: 18,
    backgroundColor: colors["primary-dark"],
  },
  heroHint: { fontSize: 15, fontWeight: "700", color: colors["primary-soft"] },
  heroTitle: { fontSize: 23, lineHeight: 30, fontWeight: "800", color: "#fff" },
  heroCount: { fontSize: 16, fontWeight: "700", color: "#fff" },
  heroCapy: { borderRadius: 60, padding: 6, backgroundColor: "rgba(255,255,255,0.12)" },
});
