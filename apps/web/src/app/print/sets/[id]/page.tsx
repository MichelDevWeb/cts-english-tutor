import { ApiError, type Question } from "@cts/shared";
import Link from "next/link";
import { notFound } from "next/navigation";
import { t } from "@/lib/i18n";
import { dottedGaps, keyFor, LETTERS, WORKSHEET_INSTRUCTIONS } from "@/lib/export/worksheet-text";
import { requireRole, serverApi } from "@/lib/session";
import { PrintButton } from "@/components/print-button";

/** Printable worksheet (A4, Times New Roman); the browser's print dialog saves it as PDF. */
export default async function PrintSetPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("teacher", "admin");
  const { id } = await params;
  const { set, questions } = await (await serverApi()).getQuestionSet(id).catch((err: unknown) => {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  });
  const qs = questions.map((q) => q.question);
  let section = 0;
  return (
    <>
      <style>{`
        @page { size: A4; margin: 2cm 2cm 2cm 3cm; }
        .sheet { font-family: "Times New Roman", Times, serif; font-size: 13pt; line-height: 1.4; color: #000; }
        .sheet .opts { display: grid; grid-template-columns: repeat(4, 1fr); padding-left: 1.5em; }
        .sheet .line { border-bottom: 1px dotted #000; height: 1.6em; margin-left: 1.5em; }
        .sheet .key { break-before: page; }
        .sheet .q { break-inside: avoid; margin: 0.2em 0; }
        @media print { .no-print { display: none !important; } body { background: #fff; } }
      `}</style>
      <div className="no-print flex flex-wrap items-center gap-3 border-b border-line bg-white p-4">
        <PrintButton />
        <Link href={`/teacher/sets/${set.id}`} className="font-bold text-primary-dark underline">
          {t.export.back}
        </Link>
        <span className="text-sm text-muted">{t.export.printHint}</span>
      </div>
      <main className="sheet mx-auto max-w-[17cm] bg-white p-6 print:max-w-none print:p-0">
        <p>Họ và tên: ………………………………………… Lớp: …………</p>
        <h1 className="my-2 text-center text-[15pt] font-bold uppercase">{set.title}</h1>
        {qs.map((q, i) => {
          const header = i === 0 || qs[i - 1]!.type !== q.type;
          if (header) section++;
          return (
            <div key={questions[i]!.id}>
              {header && (
                <p className="mt-3 font-bold break-after-avoid">
                  Exercise {section}. {WORKSHEET_INSTRUCTIONS[q.type]}
                </p>
              )}
              <QuestionBlock n={i + 1} q={q} />
            </div>
          );
        })}
        <section className="key">
          <h2 className="mb-2 text-center text-[15pt] font-bold">ĐÁP ÁN VÀ GIẢI THÍCH</h2>
          {qs.map((q, i) => (
            <div key={questions[i]!.id} className="q">
              <p className="font-bold">
                {i + 1}. {keyFor(q)}
              </p>
              <p className="pl-6">- {q.explanationVi}</p>
            </div>
          ))}
        </section>
      </main>
    </>
  );
}

function Opts({ items }: { items: React.ReactNode[] }) {
  return (
    <div className="opts">
      {items.map((o, i) => (
        <span key={i}>
          <b>{LETTERS[i]}.</b> {o}
        </span>
      ))}
    </div>
  );
}

function Under({ word, part }: { word: string; part: string }) {
  const at = word.toLowerCase().indexOf(part.toLowerCase());
  if (at < 0) return <>{word}</>;
  return (
    <>
      {word.slice(0, at)}
      <u className="font-bold">{word.slice(at, at + part.length)}</u>
      {word.slice(at + part.length)}
    </>
  );
}

function QuestionBlock({ n, q }: { n: number; q: Question }) {
  const num = <b>{n}. </b>;
  switch (q.type) {
    case "mcq":
      return (
        <div className="q">
          <p>
            {num}
            {dottedGaps(q.stem)}
          </p>
          <Opts items={q.options} />
        </div>
      );
    case "fill_blank":
    case "verb_form":
      return (
        <div className="q">
          {q.type === "fill_blank" && q.wordBank.length > 0 && (
            <p>
              <i>Word bank: </i>
              {q.wordBank.join(" / ")}
            </p>
          )}
          <p>
            {num}
            {dottedGaps(q.stem)}
          </p>
        </div>
      );
    case "reorder":
    case "rewrite":
      return (
        <div className="q">
          <p>
            {num}
            {q.type === "reorder" ? q.fragments.join(" / ") : q.original}
          </p>
          <p className="pl-6">→ {q.type === "rewrite" && q.cue} ………………………………………………………</p>
        </div>
      );
    case "reading":
      return (
        <div>
          {q.title && <p className="text-center font-bold">{q.title}</p>}
          <p className="pl-6 whitespace-pre-line">{q.passage}</p>
          {q.items.map((item, i) => (
            <div key={i} className="q">
              <p>
                <b>
                  {n}.{i + 1}.{" "}
                </b>
                {item.kind === "true_false" ? item.statement : item.stem}
                {item.kind === "true_false" && <i> (True / False)</i>}
              </p>
              {item.kind === "mcq" && <Opts items={item.options} />}
              {item.kind === "short_answer" && <div className="line" />}
            </div>
          ))}
        </div>
      );
    case "error_id": {
      const parts: React.ReactNode[] = [];
      let rest = q.sentence;
      q.options.forEach((o, i) => {
        const at = rest.indexOf(o);
        if (at < 0) return;
        parts.push(
          rest.slice(0, at),
          <u key={i}>{o}</u>,
          <sub key={`s${i}`} className="font-bold">
            {LETTERS[i]}
          </sub>,
        );
        rest = rest.slice(at + o.length);
      });
      parts.push(rest);
      return (
        <p className="q">
          {num}
          {parts}
        </p>
      );
    }
    case "pronunciation":
      return (
        <div className="q">
          <p>{num}</p>
          <Opts
            items={q.words.map((w) => (
              <Under key={w.word} word={w.word} part={w.underlined} />
            ))}
          />
        </div>
      );
    case "stress":
      return (
        <div className="q">
          <p>{num}</p>
          <Opts items={q.words.map((w) => w.word)} />
        </div>
      );
    case "writing":
      return (
        <div>
          <p className="q">
            {num}
            {q.prompt}
            {(q.minWords || q.maxWords) &&
              ` (${[q.minWords, q.maxWords].filter(Boolean).join("–")} words)`}
          </p>
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="line" />
          ))}
        </div>
      );
    case "speaking":
      return (
        <div className="q">
          <p>
            {num}
            {q.prompt}
          </p>
          {q.targetSentence && <p className="pl-6 italic">{q.targetSentence}</p>}
        </div>
      );
  }
}
