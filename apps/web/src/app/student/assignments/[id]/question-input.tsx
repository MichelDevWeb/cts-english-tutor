"use client";

import {
  splitBlanks,
  type QuestionResponse,
  type ResponseOf,
  type StudentQuestion,
} from "@cts/shared";
import { RotateCcw } from "lucide-react";
import { inputClass } from "@/components/ui";
import { t } from "@/lib/i18n";

const LETTERS = "ABCDEF";

/** Big answer buttons: at least 64px high, readable for grade-1 children. */
function Choices({
  options,
  value,
  onPick,
  render,
}: {
  options: readonly string[];
  value: number | null;
  onPick: (i: number) => void;
  render?: (option: string, i: number) => React.ReactNode;
}) {
  return (
    <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
      {options.map((o, i) => {
        const on = value === i;
        return (
          <button
            key={i}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(i)}
            className={`flex min-h-16 items-center gap-3 rounded-2xl border-2 border-b-4 px-4 py-3 text-left text-xl font-bold transition active:translate-y-0.5 ${
              on
                ? "border-primary-dark bg-primary text-white"
                : "border-line bg-white hover:bg-primary-soft"
            }`}
          >
            <span
              className={`grid size-9 shrink-0 place-items-center rounded-full text-base ${
                on ? "bg-white text-primary-dark" : "bg-slate-100 text-muted"
              }`}
            >
              {LETTERS[i]}
            </span>
            <span>{render ? render(o, i) : o}</span>
          </button>
        );
      })}
    </div>
  );
}

const gapClass = `${inputClass} mx-1 my-1 inline-block w-40 text-center text-xl font-bold`;

function Gaps({
  stem,
  values,
  hints,
  onChange,
}: {
  stem: string;
  values: string[];
  hints?: string[];
  onChange: (values: string[]) => void;
}) {
  const parts = splitBlanks(stem);
  return (
    <p className="text-2xl leading-loose font-semibold">
      {parts.map((text, i) => (
        <span key={i}>
          {text}
          {i < parts.length - 1 && (
            <>
              <input
                aria-label={`${t.play.typeHere} ${i + 1}`}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className={gapClass}
                value={values[i] ?? ""}
                onChange={(e) => {
                  const next = [...values];
                  next[i] = e.target.value;
                  onChange(next);
                }}
              />
              {hints?.[i] && <span className="text-muted">({hints[i]})</span>}
            </>
          )}
        </span>
      ))}
    </p>
  );
}

function Underlined({ word, part }: { word: string; part: string }) {
  const at = word.toLowerCase().indexOf(part.toLowerCase());
  if (at < 0) return <>{word}</>;
  return (
    <>
      {word.slice(0, at)}
      <u className="decoration-4 underline-offset-4">{word.slice(at, at + part.length)}</u>
      {word.slice(at + part.length)}
    </>
  );
}

export function instructionFor(q: StudentQuestion): string {
  switch (q.type) {
    case "mcq":
      return t.play.chooseOne;
    case "fill_blank":
      return t.play.fillBlanks;
    case "verb_form":
      return t.play.verbForm;
    case "reorder":
      return t.play.reorder;
    case "rewrite":
      return t.play.rewrite;
    case "reading":
      return t.play.reading;
    case "error_id":
      return t.play.errorId;
    case "pronunciation":
      return t.play.pronunciation;
    case "stress":
      return t.play.stress;
    case "writing":
      return t.play.writeHere;
    case "speaking":
      return t.play.speaking;
  }
}

/** The answer area for one question; `value` always has the question's type. */
export function QuestionInput({
  q,
  value,
  onChange,
}: {
  q: StudentQuestion;
  value: QuestionResponse;
  onChange: (r: QuestionResponse) => void;
}) {
  switch (q.type) {
    case "mcq":
    case "error_id":
    case "pronunciation":
    case "stress": {
      const v = value as ResponseOf<"mcq">;
      const pick = (choice: number) => onChange({ type: q.type, choice });
      if (q.type === "mcq")
        return (
          <div className="space-y-5">
            <p className="text-2xl font-semibold">{q.stem}</p>
            <Choices options={q.options} value={v.choice} onPick={pick} />
          </div>
        );
      if (q.type === "error_id")
        return (
          <div className="space-y-5">
            <p className="text-2xl font-semibold">{q.sentence}</p>
            <Choices options={q.options} value={v.choice} onPick={pick} />
          </div>
        );
      if (q.type === "pronunciation")
        return (
          <Choices
            options={q.words.map((w) => w.word)}
            value={v.choice}
            onPick={pick}
            render={(_, i) => <Underlined word={q.words[i]!.word} part={q.words[i]!.underlined} />}
          />
        );
      return <Choices options={q.words.map((w) => w.word)} value={v.choice} onPick={pick} />;
    }
    case "fill_blank": {
      const v = value as ResponseOf<"fill_blank">;
      return (
        <div className="space-y-4">
          {q.wordBank.length > 0 && (
            <p className="flex flex-wrap items-center gap-2 text-lg">
              <span className="font-bold text-muted">{t.play.wordBank}:</span>
              {q.wordBank.map((w) => (
                <span
                  key={w}
                  className="rounded-full bg-accent-soft px-3 py-1 font-bold text-accent-dark"
                >
                  {w}
                </span>
              ))}
            </p>
          )}
          <Gaps
            stem={q.stem}
            values={v.blanks}
            onChange={(blanks) => onChange({ type: q.type, blanks })}
          />
        </div>
      );
    }
    case "verb_form": {
      const v = value as ResponseOf<"verb_form">;
      // The base verb is already in the stem as "(play)"; no need to repeat it.
      return (
        <Gaps
          stem={q.stem}
          values={v.blanks}
          onChange={(blanks) => onChange({ type: q.type, blanks })}
        />
      );
    }
    case "reorder": {
      const v = value as ResponseOf<"reorder">;
      const used = new Set(v.order);
      return (
        <div className="space-y-5">
          <div
            aria-live="polite"
            className="flex min-h-20 flex-wrap items-center gap-2 rounded-2xl border-2 border-dashed border-line bg-canvas p-3 text-2xl font-bold"
          >
            {v.order.map((i, n) => (
              <button
                key={n}
                type="button"
                className="min-h-14 rounded-xl border-2 border-b-4 border-primary-dark bg-primary px-4 text-white"
                onClick={() =>
                  onChange({ type: "reorder", order: v.order.filter((_, k) => k !== n) })
                }
              >
                {q.fragments[i]}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            {q.fragments.map((f, i) =>
              used.has(i) ? null : (
                <button
                  key={i}
                  type="button"
                  className="min-h-14 rounded-xl border-2 border-b-4 border-line bg-white px-4 text-2xl font-bold hover:bg-primary-soft"
                  onClick={() => onChange({ type: "reorder", order: [...v.order, i] })}
                >
                  {f}
                </button>
              ),
            )}
          </div>
          {v.order.length > 0 && (
            <button
              type="button"
              className="inline-flex min-h-12 items-center gap-2 font-bold text-muted"
              onClick={() => onChange({ type: "reorder", order: [] })}
            >
              <RotateCcw size={20} /> {t.play.reorderAgain}
            </button>
          )}
        </div>
      );
    }
    case "rewrite": {
      const v = value as ResponseOf<"rewrite">;
      return (
        <div className="space-y-4">
          <p className="text-2xl font-semibold">{q.original}</p>
          <p className="text-xl">
            <span className="font-bold text-primary-dark">{q.cue}</span> …
          </p>
          <textarea
            aria-label={t.play.typeHere}
            rows={2}
            autoCapitalize="none"
            className={`${inputClass} w-full text-xl`}
            value={v.text}
            onChange={(e) => onChange({ type: "rewrite", text: e.target.value })}
          />
        </div>
      );
    }
    case "reading": {
      const v = value as ResponseOf<"reading">;
      const set = (i: number, a: number | boolean | string) => {
        const items = [...v.items];
        items[i] = a;
        onChange({ type: "reading", items });
      };
      return (
        <div className="space-y-6">
          <article className="rounded-2xl bg-canvas p-4 text-xl leading-relaxed">
            {q.title && <h3 className="mb-2 font-extrabold">{q.title}</h3>}
            <p className="whitespace-pre-line">{q.passage}</p>
          </article>
          {q.items.map((item, i) => (
            <div key={i} className="space-y-3">
              <p className="text-xl font-bold">
                {i + 1}. {item.kind === "true_false" ? item.statement : item.stem}
              </p>
              {item.kind === "mcq" && (
                <Choices
                  options={item.options}
                  value={typeof v.items[i] === "number" ? (v.items[i] as number) : null}
                  onPick={(c) => set(i, c)}
                />
              )}
              {item.kind === "true_false" && (
                <Choices
                  options={[t.play.yes, t.play.no]}
                  value={v.items[i] === true ? 0 : v.items[i] === false ? 1 : null}
                  onPick={(c) => set(i, c === 0)}
                />
              )}
              {item.kind === "short_answer" && (
                <input
                  aria-label={`${t.play.typeHere} ${i + 1}`}
                  autoCapitalize="none"
                  className={`${inputClass} w-full text-xl`}
                  value={typeof v.items[i] === "string" ? (v.items[i] as string) : ""}
                  onChange={(e) => set(i, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>
      );
    }
    case "writing":
    case "speaking": {
      const v = value as ResponseOf<"writing">;
      const words = v.text.trim() ? v.text.trim().split(/\s+/).length : 0;
      return (
        <div className="space-y-4">
          <p className="text-2xl font-semibold">{q.prompt}</p>
          {q.type === "speaking" && q.targetSentence && (
            <p className="rounded-2xl bg-accent-soft p-4 text-2xl font-bold">{q.targetSentence}</p>
          )}
          <textarea
            aria-label={t.play.writeHere}
            rows={q.type === "writing" ? 8 : 3}
            className={`${inputClass} w-full text-xl`}
            value={v.text}
            onChange={(e) => onChange({ type: q.type, text: e.target.value })}
          />
          {q.type === "writing" && (
            <p className="text-muted">
              {words} {t.play.words}
              {q.minWords || q.maxWords ? ` (${q.minWords ?? ""}–${q.maxWords ?? ""})` : ""}
            </p>
          )}
        </div>
      );
    }
  }
}
