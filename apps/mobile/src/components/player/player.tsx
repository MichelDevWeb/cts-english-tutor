import {
  answeredCount,
  ApiError,
  emptyResponse,
  type AttemptView,
  type QuestionResponse,
} from "@cts/shared";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { BigButton, colors, EmptyState } from "../ui";
import { instructionFor, QuestionInput } from "./question-input";
import { Result } from "./result";

type SaveState = "idle" | "saving" | "saved" | "failed";

/**
 * One question per screen. The draft is saved a second after each change, when the app goes to
 * the background and when the screen is left, so the student continues where they stopped.
 */
export function Player({ assignmentId }: { assignmentId: string }) {
  const [attempt, setAttempt] = useState<AttemptView | null>(null);
  const [error, setError] = useState<"not_found" | "load" | null>(null);
  const [responses, setResponses] = useState<Record<string, QuestionResponse>>({});
  const [index, setIndex] = useState(0);
  const [save, setSave] = useState<SaveState>("idle");
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const dirty = useRef(new Set<string>());
  const latest = useRef(responses);
  latest.current = responses;
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const { attempt } = await api.startAttempt(assignmentId);
      setAttempt(attempt);
      setResponses(attempt.responses);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 404 ? "not_found" : "load");
    }
  }, [assignmentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const pending = () =>
    [...dirty.current].flatMap((questionId) => {
      const response = latest.current[questionId];
      return response ? [{ questionId, response }] : [];
    });

  const flush = useCallback(async () => {
    if (!attempt || attempt.submittedAt || dirty.current.size === 0) return;
    const answers = pending();
    dirty.current.clear();
    setSave("saving");
    try {
      await api.saveAnswers(attempt.id, { answers });
      setSave("saved");
    } catch {
      for (const a of answers) dirty.current.add(a.questionId);
      setSave("failed");
    }
  }, [attempt]);

  useEffect(() => {
    if (dirty.current.size === 0) return;
    const timer = setTimeout(() => void flush(), save === "failed" ? 5000 : 1000);
    return () => clearTimeout(timer);
  }, [responses, save, flush]);

  // Leaving the app or this screen saves at once.
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") void flush();
    });
    return () => {
      sub.remove();
      void flush();
    };
  }, [flush]);

  if (error) {
    return (
      <View style={{ flex: 1, gap: 12 }}>
        <EmptyState emoji="🙈" text={error === "not_found" ? t.play.notFound : t.play.loadFailed} />
        {error === "load" && <BigButton label={t.play.retry} onPress={() => void load()} />}
        <BigButton label={t.play.home} variant="secondary" onPress={() => router.back()} />
      </View>
    );
  }
  if (!attempt)
    return <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} />;
  if (attempt.result) return <Result attempt={attempt} />;

  const qs = attempt.questions;
  const current = qs[index]!;
  const value = responses[current.id] ?? emptyResponse(current.question);
  const done = answeredCount(
    qs.map((q) => q.id),
    responses,
  );
  const last = index === qs.length - 1;

  const go = (i: number) => {
    setIndex(i);
    setConfirming(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
  };

  const change = (r: QuestionResponse) => {
    dirty.current.add(current.id);
    setResponses((prev) => ({ ...prev, [current.id]: r }));
    setSave("idle");
    setConfirming(false);
  };

  const submit = async () => {
    if (done < qs.length && !confirming) {
      setConfirming(true);
      return;
    }
    setSubmitting(true);
    try {
      const { attempt: graded } = await api.submitAttempt(attempt.id, { answers: pending() });
      dirty.current.clear();
      setAttempt(graded);
    } catch {
      setSave("failed");
    } finally {
      setSubmitting(false);
    }
  };

  const saveText =
    save === "saving"
      ? t.play.saving
      : save === "saved"
        ? t.play.saved
        : save === "failed"
          ? t.play.saveFailed
          : " ";

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={s.top}>
        <View style={s.topRow}>
          <Text style={s.count}>
            {t.play.question} {index + 1}/{qs.length}
          </Text>
          <Text style={s.save}>{saveText}</Text>
        </View>
        <View
          style={s.bar}
          accessibilityRole="progressbar"
          accessibilityValue={{ min: 0, max: qs.length, now: done }}
        >
          <View style={[s.barFill, { width: `${(done / qs.length) * 100}%` }]} />
        </View>
      </View>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ gap: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={s.instruction}>{instructionFor(current.question)}</Text>
        <QuestionInput key={current.id} q={current.question} value={value} onChange={change} />
        {confirming && (
          <Text accessibilityRole="alert" style={s.warn}>
            {qs.length - done} {t.play.unanswered}.
          </Text>
        )}
      </ScrollView>
      <View style={s.bottom}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.play.back}
          disabled={index === 0}
          onPress={() => go(index - 1)}
          style={[s.arrow, index === 0 && { opacity: 0.4 }]}
        >
          <Text style={s.arrowText}>←</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          {last || confirming ? (
            <BigButton
              label={confirming ? t.play.submitAnyway : t.play.submit}
              loading={submitting}
              onPress={() => void submit()}
            />
          ) : (
            <BigButton label={`${t.play.next} →`} onPress={() => go(index + 1)} />
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  top: { gap: 8, paddingBottom: 12 },
  topRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  count: { fontSize: 18, fontWeight: "800", color: colors.primaryDark },
  save: { fontSize: 14, color: colors.muted },
  bar: { height: 12, borderRadius: 6, backgroundColor: "#E2E8F0", overflow: "hidden" },
  barFill: { height: 12, borderRadius: 6, backgroundColor: colors.primary },
  instruction: { fontSize: 18, fontWeight: "700", color: colors.muted },
  warn: {
    fontSize: 18,
    fontWeight: "800",
    color: "#92400E",
    backgroundColor: "#FEF3C7",
    borderRadius: 14,
    padding: 14,
    overflow: "hidden",
  },
  bottom: { flexDirection: "row", gap: 12, paddingTop: 12 },
  arrow: {
    width: 64,
    minHeight: 56,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.primary,
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  arrowText: { fontSize: 28, fontWeight: "800", color: colors.primary },
});
