import { schema } from "@cts/db";
import {
  type CurriculumOverview,
  type CurriculumTextbookSummary,
  unitsQuerySchema,
  type UnitOption,
} from "@cts/shared";
import { asc, eq } from "drizzle-orm";
import { Hono } from "hono";
import type { AppEnv } from "../env";
import { HttpError } from "../http";
import { requireRole } from "../middleware";

const { grades, textbooks, textbookSeries, units } = schema;

/** Curriculum lookups for pickers and overview (shared reference data, no owner). */
export const curriculumRoutes = new Hono<AppEnv>()
  .get("/curriculum/overview", requireRole("teacher", "admin"), async (c) => {
    const { db } = c.var.deps;
    const [gradeRows, textbookRows, unitRows] = await Promise.all([
      db
        .select({ id: grades.id, level: grades.level, stage: grades.stage })
        .from(grades)
        .orderBy(asc(grades.level)),
      db
        .select({
          id: textbooks.id,
          gradeId: textbooks.gradeId,
          volume: textbooks.volume,
          title: textbooks.title,
          seriesName: textbookSeries.name,
        })
        .from(textbooks)
        .innerJoin(textbookSeries, eq(textbooks.seriesId, textbookSeries.id))
        .orderBy(asc(textbooks.title), asc(textbooks.volume)),
      db.select({ id: units.id, textbookId: units.textbookId }).from(units),
    ]);

    const unitCountByTextbook = new Map<string, number>();
    for (const u of unitRows) {
      unitCountByTextbook.set(u.textbookId, (unitCountByTextbook.get(u.textbookId) ?? 0) + 1);
    }

    const textbooksByGrade = new Map<string, CurriculumTextbookSummary[]>();
    for (const tb of textbookRows) {
      const list = textbooksByGrade.get(tb.gradeId) ?? [];
      list.push({
        id: tb.id,
        title: tb.title,
        seriesName: tb.seriesName,
        volume: tb.volume,
        unitCount: unitCountByTextbook.get(tb.id) ?? 0,
      });
      textbooksByGrade.set(tb.gradeId, list);
    }

    const overview: CurriculumOverview = {
      grades: gradeRows.map((g) => {
        const list = textbooksByGrade.get(g.id) ?? [];
        const unitCount = list.reduce((sum, tb) => sum + tb.unitCount, 0);
        return {
          level: g.level,
          stage: g.stage,
          unitCount,
          textbooks: list,
        };
      }),
    };
    return c.json(overview);
  })

  .get("/curriculum/units", requireRole("teacher", "admin"), async (c) => {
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
  });
