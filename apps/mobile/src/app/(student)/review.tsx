import { daysBetween, formatDay, type ReviewMissedItem } from "@cts/shared";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { GraduationCap } from "../../components/icons";
import { LoadState } from "../../components/load-state";
import { FadeInItem } from "../../components/motion";
import { Text } from "../../components/text";
import { BigButton, Card, EmptyState, Heading, Screen } from "../../components/ui";
import { api } from "../../lib/api";
import { haptics } from "../../lib/haptics";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { useLoad } from "../../lib/use-load";

function promptOf(item: ReviewMissedItem): string {
  const q = item.question;
  if ("stem" in q && typeof q.stem === "string") return q.stem;
  if ("sentence" in q && typeof q.sentence === "string") return q.sentence;
  if ("original" in q && typeof q.original === "string") return q.original;
  if ("prompt" in q && typeof q.prompt === "string") return q.prompt;
  return q.type;
}

export default function StudentReviewScreen() {
  const { colors, surface } = useTheme();
  const load = useCallback(() => api.myReview(), []);
  const { data, failed, refreshing, reload } = useLoad(load);

  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [picks, setPicks] = useState<Record<string, number>>({});

  const today = new Date().toISOString().slice(0, 10);

  return (
    <Screen
      title={t.studentV2.reviewTitle}
      refreshing={refreshing}
      onRefresh={() => void reload()}
    >
      {!data ? (
        <LoadState failed={failed} onRetry={() => void reload()} />
      ) : (
        <>
          {data.exams.length > 0 && (
            <>
              <Heading>{t.studentV2.upcomingExams}</Heading>
              {data.exams.map((exam, idx) => (
                <FadeInItem key={exam.id} index={idx}>
                  <Card
                    style={[
                      st.examRow,
                      { backgroundColor: colors["accent-soft"], borderColor: colors["accent-edge"] },
                    ]}
                  >
                    <GraduationCap size={28} color={colors["accent-dark"]} />
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 18, fontWeight: "800", color: colors.ink }}>
                        {exam.title} ·{" "}
                        {Math.max(0, daysBetween(today, exam.date)) === 0
                          ? t.schedule.examToday
                          : t.schedule.daysLeft.replace(
                              "{n}",
                              String(Math.max(0, daysBetween(today, exam.date))),
                            )}
                      </Text>
                      <Text style={{ fontSize: 14, color: colors["accent-dark"] }}>
                        {formatDay(exam.date)}
                      </Text>
                      {exam.focus ? (
                        <Text style={{ fontSize: 15, color: colors.ink, marginTop: 2 }}>
                          {exam.focus}
                        </Text>
                      ) : null}
                    </View>
                  </Card>
                </FadeInItem>
              ))}
            </>
          )}

          <Heading>{t.studentV2.missedQuestions}</Heading>
          {data.missedItems.length === 0 ? (
            <EmptyState pose="love" text={t.studentV2.noMissed} />
          ) : (
            data.missedItems.map((item, idx) => {
              const isOpen = Boolean(revealed[item.questionId]);
              const q = item.question;
              const isMcq = q.type === "mcq";
              const picked = picks[item.questionId];

              return (
                <FadeInItem key={item.questionId} index={idx}>
                  <Card style={{ gap: 10 }}>
                    <Text style={{ fontSize: 13, fontWeight: "700", color: colors.muted }}>
                      {item.setTitle}
                    </Text>
                    <Text style={{ fontSize: 18, lineHeight: 26, fontWeight: "800", color: colors.ink }}>
                      {promptOf(item)}
                    </Text>

                    {isMcq && (
                      <View style={{ gap: 8 }}>
                        {q.options.map((opt, i) => {
                          const chosen = picked === i;
                          const right = i === q.answerIndex;
                          const bg =
                            chosen && right
                              ? colors["primary-soft"]
                              : chosen && !right
                                ? colors["danger-soft"]
                                : surface.surfaceSubtle;
                          const border =
                            chosen && right
                              ? colors.primary
                              : chosen && !right
                                ? colors.danger
                                : colors.line;
                          return (
                            <Pressable
                              key={i}
                              onPress={() => {
                                haptics.selection();
                                setPicks((cur) => ({ ...cur, [item.questionId]: i }));
                                setRevealed((cur) => ({ ...cur, [item.questionId]: true }));
                              }}
                              style={[st.option, { backgroundColor: bg, borderColor: border }]}
                            >
                              <Text style={{ fontSize: 16, fontWeight: "700", color: colors.ink }}>
                                {String.fromCharCode(65 + i)}. {opt}
                              </Text>
                            </Pressable>
                          );
                        })}
                        {picked !== undefined && (
                          <Text
                            style={{
                              fontSize: 15,
                              fontWeight: "800",
                              color: picked === q.answerIndex ? colors["primary-dark"] : colors.danger,
                            }}
                          >
                            {picked === q.answerIndex
                              ? t.studentV2.correctResult
                              : t.studentV2.wrongResult}
                          </Text>
                        )}
                      </View>
                    )}

                    {isOpen ? (
                      <View
                        style={[
                          st.explain,
                          { backgroundColor: colors["primary-soft"], borderColor: colors.primary },
                        ]}
                      >
                        {item.correctAnswer ? (
                          <Text style={{ fontSize: 15, fontWeight: "800", color: colors["primary-dark"] }}>
                            {t.play.answerIs}: {item.correctAnswer}
                          </Text>
                        ) : null}
                        <Text style={{ fontSize: 15, lineHeight: 22, color: colors.ink }}>
                          {item.explanationVi}
                        </Text>
                      </View>
                    ) : (
                      <BigButton
                        variant="secondary"
                        label={t.studentV2.showAnswer}
                        onPress={() => setRevealed((cur) => ({ ...cur, [item.questionId]: true }))}
                      />
                    )}
                  </Card>
                </FadeInItem>
              );
            })
          )}
        </>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  examRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  option: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  explain: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
});
