import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import {
  exerciseSetSchema,
  grammarSheetSchema,
  lessonPlan5512Schema,
  questionSchema,
  tutorLessonPlanSchema,
  vocabListSchema,
} from "@cts/shared";
import { describe, expect, it } from "vitest";
import type { z } from "zod";

type Json = Record<string, unknown>;

/** Keywords structured outputs does not accept (the SDK helper moves them to descriptions). */
const UNSUPPORTED = [
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "minLength",
  "maxLength",
  "pattern",
];

/** Walk a JSON Schema and report what structured outputs would reject. */
function problems(root: Json): string[] {
  const out: string[] = [];
  const defs = (root.$defs ?? {}) as Record<string, Json>;

  function walk(node: unknown, path: string, refs: string[]): void {
    if (Array.isArray(node)) return node.forEach((n, i) => walk(n, `${path}[${i}]`, refs));
    if (!node || typeof node !== "object") return;
    const n = node as Json;
    for (const k of UNSUPPORTED) if (k in n) out.push(`${path}: ${k}`);
    if (n.type === "object") {
      if (n.additionalProperties !== false) out.push(`${path}: additionalProperties`);
      const keys = Object.keys((n.properties ?? {}) as Json).sort();
      const required = [...((n.required ?? []) as string[])].sort();
      if (JSON.stringify(keys) !== JSON.stringify(required)) out.push(`${path}: optional keys`);
    }
    if (typeof n.$ref === "string") {
      const name = n.$ref.replace("#/$defs/", "");
      if (refs.includes(name)) out.push(`${path}: recursive $ref ${name}`);
      else walk(defs[name], `${path}->${name}`, [...refs, name]);
    }
    for (const [k, v] of Object.entries(n)) if (k !== "$defs") walk(v, `${path}.${k}`, refs);
  }
  walk(root, "$", []);
  return out;
}

/**
 * What generation (T1.8, T1.9) sends as output_config.format. The root must be an object, so a
 * lesson plan is generated with its template's schema, not the union stored in content_versions.
 */
const schemas: Record<string, z.ZodType> = {
  lessonPlan5512: lessonPlan5512Schema,
  tutorLessonPlan: tutorLessonPlanSchema,
  grammarSheet: grammarSheetSchema,
  vocabList: vocabListSchema,
  exerciseSet: exerciseSetSchema,
};

it("a single question is a union, so it is only generated inside an exercise set", () => {
  expect(
    (betaZodOutputFormat(questionSchema as unknown as z.ZodObject).schema as Json).type,
  ).not.toBe("object");
});

describe("content schemas as structured-output JSON Schema", () => {
  for (const [name, schema] of Object.entries(schemas)) {
    it(`${name}: no recursion, closed objects, every key required, no unsupported keywords`, () => {
      const format = betaZodOutputFormat(schema as z.ZodObject);
      expect(format.type).toBe("json_schema");
      expect((format.schema as Json).type).toBe("object");
      expect(problems(format.schema as Json)).toEqual([]);
    });
  }
});
