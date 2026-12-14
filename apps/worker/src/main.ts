import { Worker } from "bullmq";
import { AI_QUEUE, handleJob, type AiJobData } from "./jobs";

const redisUrl = new URL(process.env.REDIS_URL ?? "redis://localhost:6379");

const worker = new Worker<AiJobData>(AI_QUEUE, (job) => handleJob(job.data), {
  connection: { host: redisUrl.hostname, port: Number(redisUrl.port || 6379) },
  concurrency: 2,
});

worker.on("ready", () => console.log(`Worker listening on queue "${AI_QUEUE}"`));
worker.on("failed", (job, err) => console.error(`Job ${job?.id} failed:`, err.message));

const shutdown = async () => {
  await worker.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
