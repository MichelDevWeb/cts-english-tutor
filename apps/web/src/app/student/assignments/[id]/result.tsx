import type { AttemptView } from "@cts/shared";
import { CheckCircle2, Clock, XCircle } from "lucide-react";
import Link from "next/link";
import { Mascot } from "@/components/mascot";
import { buttonClass, Card } from "@/components/ui";
import { t } from "@/lib/i18n";
import { instructionFor } from "./question-input";

/** Score on the 10-point scale, then each question with the answer and the explanation. */
export function Result({ attempt }: { attempt: AttemptView }) {
  const r = attempt.result!;
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Card play className="flex flex-wrap items-center gap-5">
        <Mascot pose={r.scoreTen >= 5 ? "cheer" : "wave"} className="size-28" />
        <div className="space-y-1">
          <p className="text-lg font-bold text-muted">
            {t.play.result} · {attempt.title}
          </p>
          <p className="text-5xl font-extrabold text-primary-dark">{r.scoreTen}</p>
          <p className="text-muted">
            {r.score} {t.play.outOf} {r.maxScore} {t.learn.points}
          </p>
          {r.pending > 0 && (
            <p className="font-bold text-accent-dark">
              {r.pending} {t.play.pendingNote}
            </p>
          )}
        </div>
      </Card>
      <ol className="space-y-3">
        {r.items.map((item, i) => {
          const q = attempt.questions.find((x) => x.id === item.questionId)!;
          const state =
            item.isCorrect === null
              ? { icon: <Clock className="text-accent-dark" />, text: t.play.pending }
              : item.isCorrect
                ? { icon: <CheckCircle2 className="text-primary" />, text: t.play.correct }
                : (item.points ?? 0) > 0
                  ? { icon: <XCircle className="text-accent-dark" />, text: t.play.partly }
                  : { icon: <XCircle className="text-danger" />, text: t.play.wrong };
          return (
            <li key={item.questionId}>
              <Card play className="space-y-2">
                <p className="flex items-center gap-2 text-lg font-extrabold">
                  {state.icon} {t.play.question} {i + 1}: {state.text}
                  <span className="ml-auto text-sm font-bold text-muted">
                    {item.points ?? "–"}/{item.maxPoints}
                  </span>
                </p>
                <p className="text-sm text-muted">{instructionFor(q.question)}</p>
                {item.correctAnswer && (
                  <p className="text-lg">
                    <span className="font-bold">{t.play.answerIs}:</span> {item.correctAnswer}
                  </p>
                )}
                <p>
                  <span className="font-bold">{t.play.explanation}:</span> {item.explanationVi}
                </p>
                {item.itemExplanationsVi && (
                  <ol className="list-decimal pl-6 text-muted">
                    {item.itemExplanationsVi.map((e, k) => (
                      <li key={k}>{e}</li>
                    ))}
                  </ol>
                )}
              </Card>
            </li>
          );
        })}
      </ol>
      <Link href="/student" className={buttonClass("primary", "lg")}>
        {t.play.home}
      </Link>
    </div>
  );
}
