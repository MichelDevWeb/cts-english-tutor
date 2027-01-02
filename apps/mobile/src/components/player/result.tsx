import { formatScore, resultMood, type AttemptView, type ResultMood } from "@cts/shared";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { useReducedMotion, ZoomIn } from "react-native-reanimated";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { BookOpen, CircleCheck, CircleX, Clock } from "../icons";
import { Mascot, type MascotPose } from "../mascot";
import { FadeInItem } from "../motion";
import { Text } from "../text";
import { BigButton, Card, Heading } from "../ui";

const POSE: Record<ResultMood, MascotPose> = {
  handedIn: "cheer",
  great: "love",
  good: "cheer",
  keepTrying: "wink",
};

export function Result({ attempt, onExit }: { attempt: AttemptView; onExit: () => void }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const r = attempt.result!;
  const mood = resultMood(r);
  const [showAll, setShowAll] = useState(false);
  const items = r.items.map((item, i) => ({ ...item, number: i + 1 }));
  const wrong = items.filter((item) => item.isCorrect === false);
  const shown = showAll ? items : wrong;
  return (
    <View style={{ flex: 1, gap: 12 }}>
      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 12 }}>
        <Animated.View
          entering={reduced ? undefined : ZoomIn.springify().damping(16)}
          style={{ alignItems: "center", gap: 4 }}
        >
          <Mascot pose={POSE[mood]} size={140} />
          <Text accessibilityRole="header" style={[s.mood, { color: colors.ink }]}>
            {t.play[mood]}
          </Text>
          <Text style={[s.small, { color: colors.muted }]}>{attempt.title}</Text>
        </Animated.View>
        {mood !== "handedIn" && (
          <FadeInItem index={1}>
            <Card style={{ flexDirection: "row" }}>
              <View style={s.stat}>
                <Text tabular style={[s.big, { color: colors["primary-dark"] }]}>
                  {formatScore(r.scoreTen)}
                </Text>
                <Text style={[s.small, { color: colors.muted }]}>{t.learn.points}</Text>
              </View>
              <View style={{ width: 1, backgroundColor: colors.line }} />
              <View style={s.stat}>
                <Text tabular style={[s.big, { color: colors.ink }]}>
                  {items.filter((i) => i.isCorrect).length}/{items.length}
                </Text>
                <Text style={[s.small, { color: colors.muted }]}>{t.play.correctCount}</Text>
              </View>
            </Card>
          </FadeInItem>
        )}
        {r.pending > 0 && (
          <Text style={[s.pending, { color: colors["accent-dark"] }]}>
            {r.pending} {t.play.pendingNote}
          </Text>
        )}
        {shown.length > 0 && (
          <Heading>
            {showAll
              ? t.play.allSolutions
              : t.play.reviewWrong.replace("{n}", String(wrong.length))}
          </Heading>
        )}
        {shown.map((item, idx) => {
          const [Icon, label, color] =
            item.isCorrect === null
              ? [Clock, t.play.pending, colors["accent-dark"]]
              : item.isCorrect
                ? [CircleCheck, t.play.correct, colors.primary]
                : (item.points ?? 0) > 0
                  ? [CircleX, t.play.partly, colors["accent-dark"]]
                  : [CircleX, t.play.wrong, colors.danger];
          return (
            <FadeInItem key={item.questionId} index={idx}>
              <Card style={{ gap: 6 }}>
                <View style={s.titleRow}>
                  <Icon size={24} color={color} />
                  <Text style={[s.title, { color }]}>
                    {t.play.question} {item.number}: {label}
                  </Text>
                </View>
                {item.correctAnswer !== "" && (
                  <Text style={[s.body, { color: colors.ink }]}>
                    <Text style={{ fontWeight: "800" }}>{t.play.answerIs}: </Text>
                    {item.correctAnswer}
                  </Text>
                )}
                <Text style={[s.body, { color: colors.ink }]}>{item.explanationVi}</Text>
                {item.itemExplanationsVi?.map((e, k) => (
                  <Text key={k} style={[s.body, { color: colors.muted }]}>
                    {k + 1}. {e}
                  </Text>
                ))}
              </Card>
            </FadeInItem>
          );
        })}
      </ScrollView>
      {!showAll && (
        <BigButton label={t.play.allSolutions} icon={BookOpen} onPress={() => setShowAll(true)} />
      )}
      <BigButton label={t.play.home} variant="secondary" onPress={onExit} />
    </View>
  );
}

const s = StyleSheet.create({
  mood: {
    fontSize: 26,
    lineHeight: 34,
    fontWeight: "800",
    textAlign: "center",
  },
  small: { fontSize: 17, textAlign: "center" },
  stat: { flex: 1, alignItems: "center" },
  big: { fontSize: 36, lineHeight: 44, fontWeight: "800" },
  pending: {
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flex: 1, fontSize: 19, fontWeight: "800" },
  body: { fontSize: 18, lineHeight: 26 },
});
