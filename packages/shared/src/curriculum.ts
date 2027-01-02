import { z } from "zod";

/** Grade 1-12 of the Vietnamese general education curriculum (GDPT 2018). */
export const gradeLevelSchema = z.number().int().min(1).max(12);
export type GradeLevel = z.infer<typeof gradeLevelSchema>;

export const SCHOOL_STAGES = ["tieu_hoc", "thcs", "thpt"] as const;
export const schoolStageSchema = z.enum(SCHOOL_STAGES);
export type SchoolStage = z.infer<typeof schoolStageSchema>;

/** Tiểu học: lớp 1-5, THCS: lớp 6-9, THPT: lớp 10-12. */
export function stageOfGrade(grade: GradeLevel): SchoolStage {
  const level = gradeLevelSchema.parse(grade);
  if (level <= 5) return "tieu_hoc";
  if (level <= 9) return "thcs";
  return "thpt";
}

/**
 * Difficulty levels used in Vietnamese exam blueprints (ma trận đề):
 * nhận biết, thông hiểu, vận dụng, vận dụng cao.
 */
export const DIFFICULTIES = ["nhan_biet", "thong_hieu", "van_dung", "van_dung_cao"] as const;
export const difficultySchema = z.enum(DIFFICULTIES);
export type Difficulty = z.infer<typeof difficultySchema>;

/** Query of GET /api/curriculum/units. */
export const unitsQuerySchema = z.object({
  gradeLevel: z.coerce.number().pipe(gradeLevelSchema),
});

export interface CurriculumTextbookSummary {
  id: string;
  title: string;
  seriesName: string;
  volume: number;
  unitCount: number;
}

export interface CurriculumGradeSummary {
  level: number;
  stage: SchoolStage;
  unitCount: number;
  textbooks: CurriculumTextbookSummary[];
}

export interface CurriculumOverview {
  grades: CurriculumGradeSummary[];
}
