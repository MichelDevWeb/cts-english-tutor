import type { Context } from "hono";
import type { z } from "zod";

export class HttpError extends Error {
  constructor(
    readonly status: 400 | 401 | 403 | 404 | 409,
    readonly code: string,
    message?: string,
  ) {
    super(message ?? code);
  }
}

/** Parse and validate a JSON body with Zod; a bad body is a 400 with the issues. */
export async function readJson<S extends z.ZodType>(c: Context, schema: S): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw new HttpError(400, "invalid_json");
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    throw new HttpError(400, "invalid_input", parsed.error.issues.map((i) => i.message).join("; "));
  }
  return parsed.data;
}
