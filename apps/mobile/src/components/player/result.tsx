import type { AttemptView } from "@cts/shared";
import { router } from "expo-router";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { t } from "../../lib/i18n";
import { BigButton, colors } from "../ui";

/** Big score on the 10-point scale, then each question with its answer and explanation. */
export function Result({ attempt }: { attempt: AttemptView }) {
  const r = attempt.result!;
  return (
    <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
      <View style={s.score} accessible accessibilityLabel={`${t.play.result} ${r.scoreTen}`}>
        <Text style={s.emoji}>{r.scoreTen >= 8 ? "🌟" : r.scoreTen >= 5 ? "👍" : "💪"}</Text>
        <Text style={s.big}>{r.scoreTen}</Text>
        <Text style={s.small}>
          {r.score} {t.play.outOf} {r.maxScore} {t.learn.points}
        </Text>
        {r.pending > 0 && (
          <Text style={[s.small, { color: "#92400E", fontWeight: "800" }]}>
            {r.pending} {t.play.pendingNote}
          </Text>
        )}
      </View>
      {r.items.map((item, i) => {
        const [mark, label, color] =
          item.isCorrect === null
            ? ["⏳", t.play.pending, "#92400E"]
            : item.isCorrect
              ? ["✅", t.play.correct, colors.primary]
              : (item.points ?? 0) > 0
                ? ["🟡", t.play.partly, "#92400E"]
                : ["❌", t.play.wrong, colors.danger];
        return (
          <View key={item.questionId} style={s.card}>
            <Text style={[s.title, { color }]}>
              {mark} {t.play.question} {i + 1}: {label}
            </Text>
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
          </View>
        );
      })}
      <BigButton label={t.play.home} onPress={() => router.back()} />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  score: { alignItems: "center", gap: 4, backgroundColor: "#fff", borderRadius: 20, padding: 20 },
  emoji: { fontSize: 56 },
  big: { fontSize: 64, fontWeight: "900", color: colors.primaryDark },
  small: { fontSize: 18, color: colors.muted, textAlign: "center" },
  card: {
    backgroundColor: "#fff",
    borderRadius: 16,
    borderWidth: 1,
    borderBottomWidth: 4,
    borderColor: colors.border,
    padding: 16,
    gap: 6,
  },
  title: { fontSize: 20, fontWeight: "800" },
  body: { fontSize: 18, lineHeight: 26, color: colors.text },
});
