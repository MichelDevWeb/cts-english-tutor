import type { ExerciseSet, Question } from "@cts/shared";
import type { Paragraph } from "docx";
import { AlignmentType, type ParagraphChild } from "docx";
import { answerLine, bullets, CM, para, run, TEXT_WIDTH, toBlob } from "./common";
import { dottedGaps as gaps, keyFor, LETTERS, WORKSHEET_INSTRUCTIONS } from "./worksheet-text";

export { keyFor, WORKSHEET_INSTRUCTIONS };

/** Options on one line, spread over 4 tab stops (2 rows when there are more than 4). */
function optionLine(options: readonly ParagraphChild[][]): Paragraph[] {
  const step = Math.floor((TEXT_WIDTH - CM / 2) / 4);
  const tabs = [0, 1, 2, 3].map((i) => CM / 2 + i * step);
  const rows: Paragraph[] = [];
  for (let i = 0; i < options.length; i += 4) {
    const children: ParagraphChild[] = [];
    options.slice(i, i + 4).forEach((o) => children.push(run("\t"), ...o));
    rows.push(para(children, { tabs }));
  }
  return rows;
}

function lettered(texts: readonly string[]): ParagraphChild[][] {
  return texts.map((t, i) => [run(`${LETTERS[i]}. `, { bold: true }), run(t)]);
}

function underlinedWord(word: string, part: string): ParagraphChild[] {
  const at = word.toLowerCase().indexOf(part.toLowerCase());
  if (at < 0) return [run(word)];
  return [
    run(word.slice(0, at)),
    run(word.slice(at, at + part.length), { underline: {}, bold: true }),
    run(word.slice(at + part.length)),
  ];
}

/** The sentence with options A-D underlined and lettered below the line, in order. */
function errorSentence(sentence: string, options: readonly string[]): ParagraphChild[] {
  const out: ParagraphChild[] = [];
  let rest = sentence;
  options.forEach((o, i) => {
    const at = rest.indexOf(o);
    if (at < 0) return;
    out.push(
      run(rest.slice(0, at)),
      run(o, { underline: {} }),
      run(LETTERS[i]!, { subScript: true, bold: true }),
    );
    rest = rest.slice(at + o.length);
  });
  out.push(run(rest));
  return out;
}

function questionBlock(n: number, q: Question): Paragraph[] {
  const num = run(`${n}. `, { bold: true });
  switch (q.type) {
    case "mcq":
      return [
        para([num, run(gaps(q.stem))], { keepNext: true }),
        ...optionLine(lettered(q.options)),
      ];
    case "fill_blank":
      return [
        ...(q.wordBank.length
          ? [para([run("Word bank: ", { italics: true }), run(q.wordBank.join(" / "))])]
          : []),
        para([num, run(gaps(q.stem))]),
      ];
    case "verb_form":
      return [para([num, run(gaps(q.stem))])];
    case "reorder":
      return [para([num, run(q.fragments.join(" / "))], { keepNext: true }), answerLine("→ ")];
    case "rewrite":
      return [para([num, run(q.original)], { keepNext: true }), answerLine(`→ ${q.cue} `)];
    case "reading":
      return [
        ...(q.title
          ? [para([run(q.title, { bold: true })], { align: AlignmentType.CENTER, keepNext: true })]
          : []),
        ...q.passage.split(/\n+/).map((p) => para(p, { indent: CM / 2 })),
        ...q.items.flatMap((item, i) => {
          const label = run(`${n}.${i + 1}. `, { bold: true });
          if (item.kind === "mcq")
            return [
              para([label, run(item.stem)], { keepNext: true }),
              ...optionLine(lettered(item.options)),
            ];
          if (item.kind === "true_false")
            return [
              para([label, run(item.statement), run("   (True / False)", { italics: true })]),
            ];
          return [para([label, run(item.stem)], { keepNext: true }), answerLine()];
        }),
      ];
    case "error_id":
      return [para([num, ...errorSentence(q.sentence, q.options)])];
    case "pronunciation":
      return [
        para([num], { keepNext: true }),
        ...optionLine(
          q.words.map((w, i) => [
            run(`${LETTERS[i]}. `, { bold: true }),
            ...underlinedWord(w.word, w.underlined),
          ]),
        ),
      ];
    case "stress":
      return [para([num], { keepNext: true }), ...optionLine(lettered(q.words.map((w) => w.word)))];
    case "writing": {
      const limit =
        q.minWords || q.maxWords
          ? ` (${[q.minWords, q.maxWords].filter(Boolean).join("–")} words)`
          : "";
      return [
        para([num, run(q.prompt + limit)], { keepNext: true }),
        ...Array.from({ length: 8 }, () => answerLine()),
      ];
    }
    case "speaking":
      return [
        para([num, run(q.prompt)], { keepNext: !!q.targetSentence }),
        ...(q.targetSentence
          ? [para([run(q.targetSentence, { italics: true })], { indent: CM / 2 })]
          : []),
      ];
  }
}

/**
 * Phiếu bài tập: header lines for the student, the questions grouped under an instruction each
 * time the type changes, and the answer key with explanations on a separate page.
 */
export async function worksheetDocx(set: ExerciseSet): Promise<Blob> {
  const body: Paragraph[] = [
    para("Họ và tên: ………………………………………… Lớp: …………", { after: 120 }),
    para([run(set.title.toUpperCase(), { bold: true, size: 30 })], {
      align: AlignmentType.CENTER,
      after: 120,
    }),
    ...(set.instructionsVi
      ? [para([run(set.instructionsVi, { italics: true })], { align: AlignmentType.CENTER })]
      : []),
  ];
  let section = 0;
  set.questions.forEach((q, i) => {
    if (i === 0 || set.questions[i - 1]!.type !== q.type) {
      section++;
      body.push(
        para([run(`Exercise ${section}. ${WORKSHEET_INSTRUCTIONS[q.type]}`, { bold: true })], {
          before: 200,
          keepNext: true,
        }),
      );
    }
    body.push(...questionBlock(i + 1, q));
  });

  const key: Paragraph[] = [
    para([run("ĐÁP ÁN VÀ GIẢI THÍCH", { bold: true, size: 30 })], {
      align: AlignmentType.CENTER,
      pageBreakBefore: true,
      after: 160,
    }),
    ...set.questions.flatMap((q, i) => [
      para([run(`${i + 1}. `, { bold: true }), run(keyFor(q), { bold: true })], { keepNext: true }),
      ...bullets([q.explanationVi]),
    ]),
  ];
  return toBlob([{ children: [...body, ...key] }], set.title);
}
