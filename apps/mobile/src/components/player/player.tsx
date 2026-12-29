import {
  answeredCount,
  ApiError,
  emptyResponse,
  type AttemptView,
  type QuestionResponse,
} from "@cts/shared";
import { router } from "expo-router";
import { ArrowLeft, ArrowRight, Send, X } from "../icons";
import { useCallback, useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  AppState,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { api } from "../../lib/api";
import { t } from "../../lib/i18n";
import { Text } from "../text";
import { BigButton, colors, EmptyState, IconButton, ProgressBar } from "../ui";
import { instructionFor, QuestionInput } from "./question-input";
import { Result } from "./result";

/** Back to where the exercise was opened; a link opened directly has nothing to go back to. */
const exit = () => (router.canGoBack() ? router.back() : router.replace("/"));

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
        <EmptyState pose="sad" text={error === "not_found" ? t.play.notFound : t.play.loadFailed} />
        {error === "load" && <BigButton label={t.play.retry} onPress={() => void load()} />}
        <BigButton label={t.play.home} variant="secondary" onPress={exit} />
      </View>
    );
  }
  if (!attempt)
    return <ActivityIndicator size="large" color={colors.primary} style={{ flex: 1 }} />;
  if (attempt.result) return <Result attempt={attempt} onExit={exit} />;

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
          : "";

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={s.top}>
        <IconButton label={t.play.exit} icon={X} onPress={exit} />
        <View style={{ flex: 1 }}>
          <ProgressBar value={done / qs.length} />
        </View>
        <Text style={s.count} accessibilityLabel={`${t.play.question} ${index + 1}/${qs.length}`}>
          {index + 1}/{qs.length}
        </Text>
      </View>
      <View style={s.info}>
        <Text style={s.instruction}>{instructionFor(current.question)}</Text>
        <Text style={s.save} accessibilityLiveRegion="polite">
          {saveText}
        </Text>
      </View>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ gap: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <QuestionInput key={current.id} q={current.question} value={value} onChange={change} />
        {confirming && (
          <Text accessibilityRole="alert" style={s.warn}>
            {qs.length - done} {t.play.unanswered}.
          </Text>
        )}
      </ScrollView>
      <View style={s.bottom}>
        <IconButton
          label={t.play.back}
          icon={ArrowLeft}
          size={60}
          disabled={index === 0}
          onPress={() => go(index - 1)}
        />
        <View style={{ flex: 1 }}>
          {last || confirming ? (
            <BigButton
              label={confirming ? t.play.submitAnyway : t.play.submit}
              icon={Send}
              loading={submitting}
              onPress={() => void submit()}
            />
          ) : (
            <BigButton label={t.play.next} icon={ArrowRight} onPress={() => go(index + 1)} />
          )}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: "row", alignItems: "center", gap: 12, paddingBottom: 12 },
  count: { fontSize: 18, fontWeight: "800", color: colors.ink },
  info: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingBottom: 12 },
  instruction: { flex: 1, fontSize: 17, fontWeight: "700", color: colors.muted },
  save: { flexShrink: 1, fontSize: 15, color: colors.muted, textAlign: "right" },
  warn: {
    fontSize: 18,
    fontWeight: "800",
    color: colors["accent-dark"],
    backgroundColor: colors["accent-soft"],
    borderRadius: 14,
    padding: 14,
    overflow: "hidden",
  },
  bottom: { flexDirection: "row", gap: 12, paddingTop: 12 },
});
