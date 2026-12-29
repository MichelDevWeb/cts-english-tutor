import Anthropic, { toFile } from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type {
  BetaContentBlockParam,
  BetaMessage,
  MessageCreateParamsNonStreaming,
} from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { schema, type Db } from "@cts/db";
import type { z } from "zod";
import { assertBudget } from "./budget";
import {
  costMicroUsd,
  DEFAULT_MODEL,
  EFFORT_BY_TASK,
  type AiTask,
  type TokenUsage,
} from "./models";

/** Request body for the beta Messages endpoint (beta for server-side fallbacks). */
export type ClaudeRequest = MessageCreateParamsNonStreaming;

/** Sends one request and resolves with the final message. Swapped for a fake in tests. */
export type ClaudeTransport = (request: ClaudeRequest) => Promise<BetaMessage>;

/**
 * Real transport: streams (long generations would otherwise hit HTTP timeouts) and returns
 * the assembled message. The SDK retries 429/5xx twice; the Workflow step retries on top.
 */
export function anthropicTransport(options: { apiKey: string; baseURL?: string }): ClaudeTransport {
  const client = new Anthropic({
    apiKey: options.apiKey,
    baseURL: options.baseURL,
    maxRetries: 2,
  });
  return (request) => client.beta.messages.stream(request).finalMessage();
}

/** A file for the Files API: uploaded once, then referenced by id from several requests. */
export interface UploadableFile {
  body: ReadableStream<Uint8Array> | Uint8Array<ArrayBuffer>;
  name: string;
  mediaType: string;
}

/** Uploads a file to the Files API and returns its id. Swapped for a fake in tests. */
export type FileUploader = (file: UploadableFile) => Promise<{ id: string }>;

/**
 * Uploaded files expire after 8 days: long enough for a job that waits up to 7 days for the
 * daily budget, short enough that textbook scans do not stay with the API provider.
 */
export const UPLOAD_EXPIRES_SECONDS = 8 * 24 * 3600;

export function anthropicFileUploader(options: { apiKey: string; baseURL?: string }): FileUploader {
  const client = new Anthropic({
    apiKey: options.apiKey,
    baseURL: options.baseURL,
    maxRetries: 2,
  });
  return async (file) => {
    const meta = await client.files.upload({
      file: await toFile(file.body, file.name, { type: file.mediaType }),
      expires_in_seconds: UPLOAD_EXPIRES_SECONDS,
    });
    return { id: meta.id };
  };
}

/**
 * Opt-in server-side fallback: if claude-opus-5-5 declines for policy reasons, the API retries
 * on its default fallback model. The answering model is in `response.model` and priced as such.
 */
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export interface ClaudeContext {
  db: Db;
  transport: ClaudeTransport;
  /** Files API upload, needed by jobs that read documents (extraction). */
  uploadFile?: FileUploader;
  /** Daily spending cap in USD (env AI_DAILY_CAP_USD). */
  dailyCapUsd: number;
  now?: () => Date;
}

export interface ClaudeCall<S extends z.ZodType> {
  task: AiTask;
  /** "<name>.v<N>", stored with the output so a result can be traced to its prompt. */
  promptRef: string;
  system: string;
  content: string | BetaContentBlockParam[];
  /** Output schema: sent as JSON Schema (structured outputs) and used to validate the reply. */
  output: S;
  maxTokens?: number;
  jobId?: string;
  userId?: string;
}

export interface ClaudeResult<T> {
  data: T;
  model: string;
  promptRef: string;
  usage: Required<TokenUsage>;
  costMicroUsd: number;
}

/** The model declined (stop_reason "refusal"): retrying the same request will not help. */
export class ClaudeRefusalError extends Error {
  override readonly name = "ClaudeRefusalError";
  constructor(readonly category: string | null) {
    super(`Claude declined the request${category ? ` (${category})` : ""}`);
  }
}

/** The reply was cut off or does not match the schema. */
export class ClaudeOutputError extends Error {
  override readonly name = "ClaudeOutputError";
}

/**
 * The only way the app calls Claude. Checks the daily cap first, sends the request with an
 * explicit effort and a JSON Schema output format, always records ai_usage (tokens are billed
 * even when the reply is unusable), then checks stop_reason before reading the content.
 */
export async function callClaude<S extends z.ZodType>(
  ctx: ClaudeContext,
  call: ClaudeCall<S>,
): Promise<ClaudeResult<z.infer<S>>> {
  const now = ctx.now ?? (() => new Date());
  await assertBudget(ctx.db, ctx.dailyCapUsd, now());

  const { type, schema: jsonSchema } = betaZodOutputFormat(call.output);
  const message = await ctx.transport({
    model: DEFAULT_MODEL,
    max_tokens: call.maxTokens ?? 16_000,
    system: call.system,
    messages: [{ role: "user", content: call.content }],
    output_config: { effort: EFFORT_BY_TASK[call.task], format: { type, schema: jsonSchema } },
    betas: [FALLBACK_BETA],
    fallbacks: "default",
  });

  const usage = {
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
    cacheReadTokens: message.usage.cache_read_input_tokens ?? 0,
    cacheWriteTokens: message.usage.cache_creation_input_tokens ?? 0,
  };
  const cost = costMicroUsd(usage, message.model);
  await ctx.db.insert(schema.aiUsage).values({
    jobId: call.jobId ?? null,
    userId: call.userId ?? null,
    model: message.model,
    // ai_usage has no cache-write column: cache writes are input tokens billed at 1.25x.
    inputTokens: usage.inputTokens + usage.cacheWriteTokens,
    outputTokens: usage.outputTokens,
    cacheReadTokens: usage.cacheReadTokens,
    costMicroUsd: cost,
    createdAt: now(),
  });

  if (message.stop_reason === "refusal") {
    throw new ClaudeRefusalError(message.stop_details?.category ?? null);
  }
  if (message.stop_reason !== "end_turn") {
    throw new ClaudeOutputError(`Unexpected stop_reason: ${message.stop_reason}`);
  }
  const text = message.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new ClaudeOutputError("Reply is not valid JSON");
  }
  const parsed = call.output.safeParse(json);
  if (!parsed.success) {
    throw new ClaudeOutputError(`Reply does not match schema: ${parsed.error.message}`);
  }
  return {
    data: parsed.data,
    model: message.model,
    promptRef: call.promptRef,
    usage,
    costMicroUsd: cost,
  };
}
