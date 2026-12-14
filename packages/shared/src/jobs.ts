import { z } from "zod";
import { gradeLevelSchema } from "./curriculum";

/** Body of POST /api/jobs/sample: one example sentence for a grammar point (T0.6 smoke test). */
export const createSampleJobSchema = z.object({
  grammarPoint: z.string().trim().min(1).max(200),
  grade: gradeLevelSchema,
});
export type CreateSampleJobInput = z.infer<typeof createSampleJobSchema>;

/** Message on the cts-ai-jobs queue: the job row holds everything else. */
export const aiJobMessageSchema = z.object({ jobId: z.string().min(1) });
export type AiJobMessage = z.infer<typeof aiJobMessageSchema>;

export type AiJobStatus = "queued" | "running" | "succeeded" | "failed" | "waiting_budget";

/** What the API returns for a job. */
export interface AiJobView {
  id: string;
  type: string;
  status: AiJobStatus;
  progress: number;
  attempts: number;
  error: string | null;
  output: Record<string, unknown> | null;
  createdAt: string;
  updatedAt: string;
}
