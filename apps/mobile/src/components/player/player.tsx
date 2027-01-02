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
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Animated, { FadeInRight, useReducedMotion } from "react-native-reanimated";
import { api } from "../../lib/api";
import { haptics } from "../../lib/haptics";
import { t } from "../../lib/i18n";
import { useTheme } from "../../lib/theme";
import { ArrowLeft, ArrowRight, Send, X } from "../icons";
import { Text } from "../text";
import { BigButton, EmptyState, IconButton, ProgressBar } from "../ui";
import { instructionFor, QuestionInput } from "./question-input";
import { Result } from "./result";

const exit = () => (router.canGoBack() ? router.back() : router.replace("/"));

type SaveState = "idle" | "saving" | "saved" | "failed";

export function Player({ assignmentId }: { assignmentId: string }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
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
    haptics.selection();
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
      haptics.warning();
      setConfirming(true);
      return;
    }
    setSubmitting(true);
    try {
      const { attempt: graded } = await api.submitAttempt(attempt.id, { answers: pending() });
      dirty.current.clear();
      haptics.success();
      setAttempt(graded);
    } catch {
      haptics.error();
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
        <Text
          tabular
          style={[s.count, { color: colors.ink }]}
          accessibilityLabel={`${t.play.question} ${index + 1}/${qs.length}`}
        >
          {index + 1}/{qs.length}
        </Text>
      </View>
      <View style={s.info}>
        <Text style={[s.instruction, { color: colors.muted }]}>
          {instructionFor(current.question)}
        </Text>
        <Text style={[s.save, { color: colors.muted }]} accessibilityLiveRegion="polite">
          {saveText}
        </Text>
      </View>
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ gap: 16, paddingBottom: 24 }}
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View
          key={current.id}
          entering={reduced ? undefined : FadeInRight.duration(200)}
        >
          <QuestionInput q={current.question} value={value} onChange={change} />
        </Animated.View>
        {confirming && (
          <Text
            accessibilityRole="alert"
            style={[
              s.warn,
              { color: colors["accent-dark"], backgroundColor: colors["accent-soft"] },
            ]}
          >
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
  count: { fontSize: 18, fontWeight: "800" },
  info: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingBottom: 12 },
  instruction: { flex: 1, fontSize: 17, fontWeight: "700" },
  save: { flexShrink: 1, fontSize: 15, textAlign: "right" },
  warn: {
    fontSize: 18,
    fontWeight: "800",
    borderRadius: 14,
    padding: 14,
    overflow: "hidden",
  },
  bottom: { flexDirection: "row", gap: 12, paddingTop: 12 },
});
