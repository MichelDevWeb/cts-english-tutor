import { correctAnswerText, splitBlanks, type Question } from "@cts/shared";

/** Worksheet text shared by the Word file and the print page (no docx import here). */
export const LETTERS = "ABCDEF";

/** Instruction line printed above each run of questions of one type (English, as in tests). */
export const WORKSHEET_INSTRUCTIONS: Record<Question["type"], string> = {
  mcq: "Choose the best answer (A, B, C or D).",
  fill_blank: "Fill in each blank with a suitable word.",
  verb_form: "Give the correct form of the verbs in brackets.",
  reorder: "Rearrange the words to make complete sentences.",
  rewrite: "Rewrite the sentences so that they mean the same as the original ones.",
  reading: "Read the passage and answer the questions.",
  error_id: "Find the underlined part that needs correction.",
  pronunciation: "Choose the word whose underlined part is pronounced differently.",
  stress: "Choose the word that has a different stress pattern from the others.",
  writing: "Writing.",
  speaking: "Speaking.",
};

/** Gaps print as dotted lines students can write on. */
export function dottedGaps(stem: string): string {
  return splitBlanks(stem).join("……………");
}

/** Short key for one question: the letter for choice questions, otherwise the answer text. */
export function keyFor(q: Question): string {
  switch (q.type) {
    case "mcq":
    case "error_id":
      return `${LETTERS[q.answerIndex]} (${q.options[q.answerIndex]})${q.type === "error_id" ? ` → ${q.correction}` : ""}`;
    case "pronunciation":
    case "stress":
      return `${LETTERS[q.answerIndex]} (${q.words[q.answerIndex]?.word})`;
    case "reading":
      return q.items
        .map((item, i) =>
          item.kind === "mcq"
            ? `${i + 1}. ${LETTERS[item.answerIndex]}`
            : item.kind === "true_false"
              ? `${i + 1}. ${item.answer ? "True" : "False"}`
              : `${i + 1}. ${item.acceptedAnswers.join(" / ")}`,
        )
        .join("; ");
    case "fill_blank":
      return q.answers.map((a) => a.join(" / ")).join("; ");
    case "verb_form":
      return q.blanks.map((b) => b.accepted.join(" / ")).join("; ");
    case "reorder":
    case "rewrite":
      return q.acceptedAnswers.join(" / ");
    case "writing":
    case "speaking":
      return correctAnswerText(q) || "(Giáo viên chấm)";
  }
}
