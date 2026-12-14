import type { z } from "zod";
import * as prompt from "../../prompts/sample.v1";
import { callClaude, type ClaudeContext, type ClaudeResult } from "../claude";

export const sampleJobInput = prompt.input;
export type SampleJobInput = z.infer<typeof prompt.input>;
export type SampleJobOutput = z.infer<typeof prompt.output>;

/** The sample job: one Claude call, used to check queueing, retries, usage logging and the cap. */
export function runSampleJob(
  ctx: ClaudeContext,
  job: { id: string; ownerId: string; input: SampleJobInput },
): Promise<ClaudeResult<SampleJobOutput>> {
  return callClaude(ctx, {
    task: "material",
    promptRef: prompt.PROMPT_REF,
    system: prompt.system,
    content: prompt.userMessage(job.input),
    output: prompt.output,
    maxTokens: 4_000,
    jobId: job.id,
    userId: job.ownerId,
  });
}
