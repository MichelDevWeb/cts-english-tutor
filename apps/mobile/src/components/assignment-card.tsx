import {
  formatDay,
  formatScore,
  isOverdue,
  vietnamToday,
  type MyAssignmentView,
} from "@cts/shared";
import { router } from "expo-router";
import { StyleSheet, View } from "react-native";
import { t } from "../lib/i18n";
import { useTheme } from "../lib/theme";
import { ChevronRight, Play } from "./icons";
import { Mascot } from "./mascot";
import { AnimatedPressable } from "./motion";
import { SkillTile } from "./skill";
import { Text } from "./text";
import { BigButton, cardStyle, ProgressBar } from "./ui";

const open = (a: MyAssignmentView) => router.push(`/assignment/${a.id}`);

function questionCount(a: MyAssignmentView): string {
  const done = a.status === "in_progress" ? `${a.answered}/` : "";
  return `${done}${a.questionCount} ${t.learn.questionsCount}`;
}

/** One assignment as a large card that opens the player or the result. */
export function AssignmentCard({ assignment: a }: { assignment: MyAssignmentView }) {
  const { colors, surface } = useTheme();
  const finished = a.status === "submitted" || a.status === "graded";
  const late = !finished && isOverdue(a.dueAt);
  const due =
    !finished && a.dueAt
      ? ` · ${t.learn.due} ${formatDay(vietnamToday(new Date(a.dueAt))).slice(0, 5)}`
      : "";
  return (
    <AnimatedPressable
      accessibilityRole="button"
      onPress={() => open(a)}
      haptic="light"
      style={[
        cardStyle,
        s.card,
        { backgroundColor: surface.surface, borderColor: colors.line },
      ]}
    >
      <SkillTile skill={a.skill} />
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[s.title, { color: colors.ink }]}>{a.title}</Text>
        <Text style={[s.detail, { color: colors.muted }]}>
          {questionCount(a)}
          {due}
        </Text>
        {late && <Text style={[s.note, { color: colors.danger }]}>{t.learn.overdue}</Text>}
        {a.status === "submitted" && (
          <Text style={[s.note, { color: colors["accent-dark"] }]}>{t.play.pending}</Text>
        )}
      </View>
      {a.status === "graded" && a.scoreTen !== null ? (
        <View style={{ alignItems: "center" }}>
          <Text tabular style={[s.score, { color: colors["primary-dark"] }]}>
            {formatScore(a.scoreTen)}
          </Text>
          <Text style={[s.detail, { color: colors.muted }]}>{t.learn.points}</Text>
        </View>
      ) : (
        <ChevronRight size={26} color={colors.primary} />
      )}
    </AnimatedPressable>
  );
}

/** The one exercise to do now, on teal. */
export function NextAssignment({ assignment: a }: { assignment: MyAssignmentView }) {
  const { isDark } = useTheme();
  const started = a.status === "in_progress";
  return (
    <View style={[s.hero, { backgroundColor: isDark ? "#0f4c46" : "#115e59" }]}>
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
  card: { minHeight: 84, flexDirection: "row", alignItems: "center", gap: 14, overflow: "hidden" },
  title: { fontSize: 19, lineHeight: 25, fontWeight: "800" },
  detail: { fontSize: 16 },
  note: { fontSize: 16, fontWeight: "800" },
  score: { fontSize: 26, lineHeight: 32, fontWeight: "800" },
  hero: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 24,
    padding: 18,
  },
  heroHint: { fontSize: 15, fontWeight: "700", color: "#ccfbf1" },
  heroTitle: { fontSize: 23, lineHeight: 30, fontWeight: "800", color: "#fff" },
  heroCount: { fontSize: 16, fontWeight: "700", color: "#fff" },
  heroCapy: { borderRadius: 60, padding: 6, backgroundColor: "rgba(255,255,255,0.12)" },
});
