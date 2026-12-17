import { schema } from "@cts/db";
import { unitsQuerySchema, type UnitOption } from "@cts/shared";
import { asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { HttpError } from "../http";
import { requireRole } from "../middleware";

const { grades, textbooks, units } = schema;

/** Curriculum lookups for pickers (shared reference data, no owner). */
export const curriculumRoutes = new Hono<AppEnv>().get(
  "/curriculum/units",
  requireRole("teacher", "admin"),
  async (c) => {
    const parsed = unitsQuerySchema.safeParse(c.req.query());
    if (!parsed.success) throw new HttpError(400, "invalid_input");
    const rows: UnitOption[] = await c.var.deps.db
      .select({
        id: units.id,
        number: units.number,
        title: units.title,
        textbookTitle: textbooks.title,
      })
      .from(units)
      .innerJoin(textbooks, eq(units.textbookId, textbooks.id))
      .innerJoin(grades, eq(textbooks.gradeId, grades.id))
      .where(eq(grades.level, parsed.data.gradeLevel))
      .orderBy(asc(textbooks.title), asc(textbooks.volume), asc(units.number));
    return c.json({ units: rows });
  },
);
