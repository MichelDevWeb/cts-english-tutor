import { formatScore, resultMood, type AttemptView, type ResultMood } from "@cts/shared";
import { BookOpen, CircleCheck, CircleX, Clock } from "../icons";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { t } from "../../lib/i18n";
import { Mascot, type MascotPose } from "../mascot";
import { Text } from "../text";
import { BigButton, Card, colors, Heading } from "../ui";

const POSE: Record<ResultMood, MascotPose> = {
  handedIn: "cheer",
  great: "love",
  good: "cheer",
  keepTrying: "wink",
};

/** Capy and the score, then the questions to look at again; the rest opens on demand. */
export function Result({ attempt, onExit }: { attempt: AttemptView; onExit: () => void }) {
  const r = attempt.result!;
  const mood = resultMood(r);
  const [showAll, setShowAll] = useState(false);
  const items = r.items.map((item, i) => ({ ...item, number: i + 1 }));
  const wrong = items.filter((item) => item.isCorrect === false);
  const shown = showAll ? items : wrong;
  return (
    <View style={{ flex: 1, gap: 12 }}>
      <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 12 }}>
        <View style={{ alignItems: "center", gap: 4 }}>
          <Mascot pose={POSE[mood]} size={140} />
          <Text accessibilityRole="header" style={s.mood}>
            {t.play[mood]}
          </Text>
          <Text style={s.small}>{attempt.title}</Text>
        </View>
        {mood !== "handedIn" && (
          <Card style={{ flexDirection: "row" }}>
            <View style={s.stat}>
              <Text style={[s.big, { color: colors["primary-dark"] }]}>
                {formatScore(r.scoreTen)}
              </Text>
              <Text style={s.small}>{t.learn.points}</Text>
            </View>
            <View style={{ width: 1, backgroundColor: colors.line }} />
            <View style={s.stat}>
              <Text style={s.big}>
                {items.filter((i) => i.isCorrect).length}/{items.length}
              </Text>
              <Text style={s.small}>{t.play.correctCount}</Text>
            </View>
          </Card>
        )}
        {r.pending > 0 && (
          <Text style={s.pending}>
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
        {shown.map((item) => {
          const [Icon, label, color] =
            item.isCorrect === null
              ? [Clock, t.play.pending, colors["accent-dark"]]
              : item.isCorrect
                ? [CircleCheck, t.play.correct, colors.primary]
                : (item.points ?? 0) > 0
                  ? [CircleX, t.play.partly, colors["accent-dark"]]
                  : [CircleX, t.play.wrong, colors.danger];
          return (
            <Card key={item.questionId} style={{ gap: 6 }}>
              <View style={s.titleRow}>
                <Icon size={24} color={color} />
                <Text style={[s.title, { color }]}>
                  {t.play.question} {item.number}: {label}
                </Text>
              </View>
              {item.correctAnswer !== "" && (
                <Text style={s.body}>
                  <Text style={{ fontWeight: "800" }}>{t.play.answerIs}: </Text>
                  {item.correctAnswer}
                </Text>
              )}
              <Text style={s.body}>{item.explanationVi}</Text>
              {item.itemExplanationsVi?.map((e, k) => (
                <Text key={k} style={[s.body, { color: colors.muted }]}>
                  {k + 1}. {e}
                </Text>
              ))}
            </Card>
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
    color: colors.ink,
    textAlign: "center",
  },
  small: { fontSize: 17, color: colors.muted, textAlign: "center" },
  stat: { flex: 1, alignItems: "center" },
  big: { fontSize: 36, lineHeight: 44, fontWeight: "800", color: colors.ink },
  pending: {
    fontSize: 17,
    fontWeight: "700",
    textAlign: "center",
    color: colors["accent-dark"],
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: { flex: 1, fontSize: 19, fontWeight: "800" },
  body: { fontSize: 18, lineHeight: 26, color: colors.ink },
});
