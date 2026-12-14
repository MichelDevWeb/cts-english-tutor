/**
 * sample.v1: the T0.6 smoke-test job. One short example sentence for a grammar point, with a
 * Vietnamese explanation. Released: never edit in place; add sample.v2 instead.
 */
import { createSampleJobSchema } from "@cts/shared";
import { z } from "zod";

export const PROMPT_REF = "sample.v1";

export const system = `You help Vietnamese teachers of English (grades 1-12, GDPT 2018 curriculum).
Write one short, natural English example sentence that shows the grammar point the teacher names,
at a level suitable for the given grade. Then explain in Vietnamese, in one or two sentences,
how the sentence shows the grammar point. Keep the sentence under 15 words.`;

/** Same schema the API validates POST /api/jobs/sample with. */
export const input = createSampleJobSchema;

export const output = z.object({
  example: z.string(),
  explanationVi: z.string(),
});

export function userMessage(data: z.infer<typeof input>): string {
  return `Grade: ${data.grade}\nGrammar point: ${data.grammarPoint}`;
}
