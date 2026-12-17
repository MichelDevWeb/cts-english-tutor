import { z } from "zod";
import { gradeLevelSchema } from "../curriculum";
import { sourcesSchema, nonEmptyText } from "./common";

/**
 * Giáo án theo Công văn 5512/BGDĐT-GDTrH, phụ lục IV:
 * I. Mục tiêu, II. Thiết bị dạy học và học liệu, III. Tiến trình dạy học với 4 hoạt động
 * (Mở đầu, Hình thành kiến thức mới, Luyện tập, Vận dụng), mỗi hoạt động có
 * a) Mục tiêu, b) Nội dung, c) Sản phẩm, d) Tổ chức thực hiện (4 bước).
 * Text is Vietnamese; English content (words, sentences, tasks) stays in English.
 */

/** d) Tổ chức thực hiện: the four steps of every activity. */
export const activityOrganizationSchema = z.object({
  /** Bước 1: Chuyển giao nhiệm vụ */
  assign: nonEmptyText(),
  /** Bước 2: Thực hiện nhiệm vụ */
  perform: nonEmptyText(),
  /** Bước 3: Báo cáo, thảo luận */
  report: nonEmptyText(),
  /** Bước 4: Kết luận, nhận định */
  conclude: nonEmptyText(),
});

export const lessonActivitySchema = z.object({
  title: nonEmptyText(),
  durationMinutes: z.number().int().min(1).max(180).nullable(),
  /** a) Mục tiêu */
  objectives: z.array(nonEmptyText()).min(1),
  /** b) Nội dung */
  content: nonEmptyText(),
  /** c) Sản phẩm */
  product: nonEmptyText(),
  /** d) Tổ chức thực hiện */
  organization: activityOrganizationSchema,
  sources: sourcesSchema,
});
export type LessonActivity = z.infer<typeof lessonActivitySchema>;

export const lessonPlan5512Schema = z.object({
  template: z.literal("cv5512"),
  info: z.object({
    school: z.string().nullable(),
    /** Tổ chuyên môn */
    department: z.string().nullable(),
    teacher: z.string().nullable(),
    grade: gradeLevelSchema,
    unitTitle: z.string().nullable(),
    lessonTitle: nonEmptyText(),
    /** Số tiết */
    periods: z.number().int().min(1).max(10),
  }),
  /** I. Mục tiêu */
  objectives: z.object({
    /** 1. Về kiến thức */
    knowledge: z.array(nonEmptyText()).min(1),
    /** 2. Về năng lực: chung (tự chủ, giao tiếp, giải quyết vấn đề) và đặc thù (ngôn ngữ) */
    competences: z.object({
      general: z.array(nonEmptyText()).min(1),
      specific: z.array(nonEmptyText()).min(1),
    }),
    /** 3. Về phẩm chất */
    qualities: z.array(nonEmptyText()).min(1),
  }),
  /** II. Thiết bị dạy học và học liệu */
  materials: z.object({
    teacher: z.array(nonEmptyText()).min(1),
    students: z.array(nonEmptyText()),
  }),
  /** III. Tiến trình dạy học: always these four activities, in this order. */
  activities: z.object({
    /** Hoạt động 1: Mở đầu (khởi động) */
    warmUp: lessonActivitySchema,
    /** Hoạt động 2: Hình thành kiến thức mới (2.1, 2.2, ...) */
    newKnowledge: z.array(lessonActivitySchema).min(1).max(6),
    /** Hoạt động 3: Luyện tập */
    practice: lessonActivitySchema,
    /** Hoạt động 4: Vận dụng */
    application: lessonActivitySchema,
  }),
  /** Bài tập về nhà, dặn dò */
  homework: z.array(nonEmptyText()),
});
export type LessonPlan5512 = z.infer<typeof lessonPlan5512Schema>;

/** A tutoring section (ôn bài cũ, nội dung mới, luyện tập). */
export const tutorSectionSchema = z.object({
  durationMinutes: z.number().int().min(1).max(180).nullable(),
  steps: z.array(nonEmptyText()).min(1),
  sources: sourcesSchema,
});

/**
 * Giáo án gia sư 1-1: shorter than CV 5512. Never holds the student's real name
 * (the prompt only gets an internal code); `notesForStudent` is about learning needs.
 */
export const tutorLessonPlanSchema = z.object({
  template: z.literal("tutor"),
  info: z.object({
    grade: gradeLevelSchema,
    unitTitle: z.string().nullable(),
    lessonTitle: nonEmptyText(),
    durationMinutes: z.number().int().min(15).max(240),
  }),
  /** Mục tiêu buổi học */
  goals: z.array(nonEmptyText()).min(1),
  /** Ôn bài cũ */
  review: tutorSectionSchema,
  /** Nội dung mới */
  newContent: tutorSectionSchema,
  /** Luyện tập */
  practice: tutorSectionSchema,
  /** Bài về nhà */
  homework: z.array(nonEmptyText()),
  /** Ghi chú riêng cho học sinh */
  notesForStudent: z.string().nullable(),
});
export type TutorLessonPlan = z.infer<typeof tutorLessonPlanSchema>;

/** Body of a lesson_plan content version: either template. */
export const lessonPlanSchema = z.discriminatedUnion("template", [
  lessonPlan5512Schema,
  tutorLessonPlanSchema,
]);
export type LessonPlan = z.infer<typeof lessonPlanSchema>;
