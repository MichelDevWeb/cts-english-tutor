"use client";

import {
  answeredCount,
  ApiError,
  emptyResponse,
  type AttemptView,
  type QuestionResponse,
} from "@cts/shared";
import { ArrowLeft, ArrowRight, Send, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { buttonClass, Card, EmptyState, ProgressBar } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";
import { instructionFor, QuestionInput } from "./question-input";
import { Result } from "./result";

type SaveState = "idle" | "saving" | "saved" | "failed";

/**
 * One question per screen. Answers are saved as a draft a second after each change and when the
 * tab is hidden or closed, so leaving and coming back resumes where the student stopped.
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

  const load = useCallback(async () => {
    setError(null);
    try {
      const { attempt } = await browserApi.startAttempt(assignmentId);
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
      await browserApi.saveAnswers(attempt.id, { answers });
      setSave("saved");
    } catch {
      for (const a of answers) dirty.current.add(a.questionId);
      setSave("failed");
    }
  }, [attempt]);

  // Debounced autosave, and a last save when the tab is hidden or the page is left.
  useEffect(() => {
    if (save !== "idle" && save !== "failed" && dirty.current.size === 0) return;
    const timer = setTimeout(() => void flush(), save === "failed" ? 5000 : 1000);
    return () => clearTimeout(timer);
  }, [responses, save, flush]);
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") void flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onHide);
    };
  }, [flush]);

  if (error)
    return (
      <Card play>
        <EmptyState text={error === "not_found" ? t.play.notFound : t.play.loadFailed} />
        <div className="flex justify-center gap-3">
          {error === "load" && (
            <button
              type="button"
              className={buttonClass("primary", "lg")}
              onClick={() => void load()}
            >
              {t.play.retry}
            </button>
          )}
          <Link href="/student" className={buttonClass("secondary", "lg")}>
            {t.play.home}
          </Link>
        </div>
      </Card>
    );
  if (!attempt) return <p className="text-lg text-muted">{t.loading}</p>;
  if (attempt.result) return <Result attempt={attempt} />;

  const qs = attempt.questions;
  const current = qs[index]!;
  const value = responses[current.id] ?? emptyResponse(current.question);
  const done = answeredCount(
    qs.map((q) => q.id),
    responses,
  );
  const last = index === qs.length - 1;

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
    const answers = pending();
    try {
      const { attempt: graded } = await browserApi.submitAttempt(attempt.id, { answers });
      dirty.current.clear();
      setAttempt(graded);
      window.scrollTo({ top: 0 });
    } catch {
      setSave("failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/student"
            aria-label={t.play.exit}
            title={t.play.exit}
            onClick={() => void flush()}
            className="-ml-2 grid size-12 shrink-0 place-items-center rounded-xl text-muted hover:bg-white"
          >
            <X size={26} aria-hidden />
          </Link>
          <h1 className="min-w-0 flex-1 text-xl font-extrabold wrap-break-word">{attempt.title}</h1>
          <span className="text-sm text-muted" aria-live="polite">
            {save === "saving"
              ? t.play.saving
              : save === "saved"
                ? t.play.saved
                : save === "failed"
                  ? t.play.saveFailed
                  : ""}
          </span>
        </div>
        <ProgressBar value={done / qs.length} label={`${done}/${qs.length}`} />
      </div>

      <Card play className="space-y-5">
        <p className="text-lg font-bold text-primary-dark">
          {t.play.question} {index + 1}/{qs.length} · {instructionFor(current.question)}
        </p>
        <QuestionInput key={current.id} q={current.question} value={value} onChange={change} />
      </Card>

      {confirming && (
        <p
          role="alert"
          className="rounded-2xl bg-accent-soft p-4 text-lg font-bold text-accent-dark"
        >
          {qs.length - done} {t.play.unanswered}.
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          className={buttonClass("secondary", "lg")}
          disabled={index === 0}
          onClick={() => setIndex(index - 1)}
        >
          <ArrowLeft size={22} /> {t.play.back}
        </button>
        {last || confirming ? (
          <button
            type="button"
            className={buttonClass("primary", "lg")}
            disabled={submitting}
            onClick={() => void submit()}
          >
            <Send size={22} /> {confirming ? t.play.submitAnyway : t.play.submit}
          </button>
        ) : (
          <button
            type="button"
            className={buttonClass("primary", "lg")}
            onClick={() => setIndex(index + 1)}
          >
            {t.play.next} <ArrowRight size={22} />
          </button>
        )}
      </div>
      {!last && !confirming && (
        <div className="text-right">
          <button
            type="button"
            className="min-h-12 font-bold text-muted underline"
            onClick={() => void submit()}
          >
            {t.play.submit}
          </button>
        </div>
      )}
      <nav aria-label={t.play.question} className="flex flex-wrap gap-2">
        {qs.map((q, i) => {
          const answered = Boolean(responses[q.id]) && answeredCount([q.id], responses) === 1;
          return (
            <button
              key={q.id}
              type="button"
              aria-current={i === index ? "step" : undefined}
              onClick={() => setIndex(i)}
              className={`size-12 rounded-xl border-2 text-lg font-bold ${
                i === index
                  ? "border-primary-dark bg-primary text-white"
                  : answered
                    ? "border-primary bg-primary-soft text-primary-dark"
                    : "border-line bg-white"
              }`}
            >
              {i + 1}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
