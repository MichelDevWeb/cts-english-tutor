import type { Env } from "./env";
import { consumeAiJobs } from "./queue";

export { AiJobWorkflow } from "./workflow";

/**
 * cts-worker: consumes the cts-ai-jobs queue and runs each job as an AiJobWorkflow instance.
 * Long AI work lives here, never inside an API request.
 */
export default {
  async fetch() {
    return Response.json({ status: "ok", service: "worker" });
  },
  async queue(batch, env) {
    await consumeAiJobs(batch, env.AI_JOB_WORKFLOW);
  },
} satisfies ExportedHandler<Env>;
