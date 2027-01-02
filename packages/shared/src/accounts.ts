import { z } from "zod";
import { gradeLevelSchema } from "./curriculum";
import type { TeacherApprovalStatus } from "./roles";

/** Student usernames: lowercase letters, digits, dot, underscore; 3-30 chars. */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,30}$/, "Tên đăng nhập gồm 3-30 ký tự a-z, 0-9, dấu chấm hoặc gạch dưới");

export const passwordSchema = z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(128);

export const teacherProfileFieldsShape = {
  phone: z.string().trim().max(30).nullish(),
  bankName: z.string().trim().max(100).nullish(),
  bankAccountNumber: z.string().trim().max(50).nullish(),
  bankAccountHolder: z.string().trim().max(120).nullish(),
  address: z.string().trim().max(300).nullish(),
  bio: z.string().trim().max(1000).nullish(),
  gradeLevels: z.array(gradeLevelSchema).max(12).optional(),
};

export const createTeacherSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().toLowerCase(),
  password: passwordSchema,
  ...teacherProfileFieldsShape,
});
export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;

/** Public self-registration proposal for teachers (starts in `pending` approval status). */
export const registerTeacherSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().toLowerCase(),
  phone: z.string().trim().min(8, "Số điện thoại tối thiểu 8 ký tự").max(30),
  password: passwordSchema,
  bankName: z.string().trim().max(100).nullish(),
  bankAccountNumber: z.string().trim().max(50).nullish(),
  bankAccountHolder: z.string().trim().max(120).nullish(),
  address: z.string().trim().max(300).nullish(),
  bio: z.string().trim().max(1000).nullish(),
  gradeLevels: z.array(gradeLevelSchema).max(12).optional(),
});
export type RegisterTeacherInput = z.infer<typeof registerTeacherSchema>;

export const updateTeacherSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    password: passwordSchema.optional(),
    ...teacherProfileFieldsShape,
  })
  .refine(
    (v) =>
      v.name !== undefined ||
      v.password !== undefined ||
      v.phone !== undefined ||
      v.bankName !== undefined ||
      v.bankAccountNumber !== undefined ||
      v.bankAccountHolder !== undefined ||
      v.address !== undefined ||
      v.bio !== undefined ||
      v.gradeLevels !== undefined,
    { message: "Provide at least one field to update" },
  );
export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>;

export const updateTeacherProfileSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
  ...teacherProfileFieldsShape,
  /** When a rejected teacher edits and re-submits for admin review. */
  resubmit: z.boolean().optional(),
});
export type UpdateTeacherProfileInput = z.infer<typeof updateTeacherProfileSchema>;

export const reviewTeacherSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  reason: z.string().trim().max(500).optional(),
});
export type ReviewTeacherInput = z.infer<typeof reviewTeacherSchema>;

export interface TeacherProfileView {
  id: string;
  name: string;
  email: string | null;
  image: string | null;
  status: TeacherApprovalStatus;
  phone: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountHolder: string | null;
  address: string | null;
  bio: string | null;
  gradeLevels: number[];
  rejectionReason: string | null;
  reviewedAt: string | null;
}

export const createStudentSchema = z.object({
  name: z.string().trim().min(1).max(100),
  username: usernameSchema,
  password: passwordSchema,
  gradeLevel: gradeLevelSchema,
  parentName: z.string().trim().max(100).nullish(),
  parentPhone: z.string().trim().max(30).nullish(),
  notes: z.string().trim().max(1000).nullish(),
});
export type CreateStudentInput = z.infer<typeof createStudentSchema>;

export const updateStudentSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    gradeLevel: gradeLevelSchema.optional(),
    parentName: z.string().trim().max(100).nullish(),
    parentPhone: z.string().trim().max(30).nullish(),
    notes: z.string().trim().max(1000).nullish(),
  })
  .refine(
    (v) =>
      v.name !== undefined ||
      v.gradeLevel !== undefined ||
      v.parentName !== undefined ||
      v.parentPhone !== undefined ||
      v.notes !== undefined,
    { message: "Provide at least one field to update" },
  );
export type UpdateStudentInput = z.infer<typeof updateStudentSchema>;

export const createInviteSchema = z.object({
  gradeLevel: gradeLevelSchema,
  expiresInDays: z.number().int().min(1).max(30).default(7),
});
export type CreateInviteInput = z.infer<typeof createInviteSchema>;

export const redeemInviteSchema = z.object({
  code: z.string().trim().toUpperCase().min(6).max(12),
  name: z.string().trim().min(1).max(100),
  username: usernameSchema,
  password: passwordSchema,
});
export type RedeemInviteInput = z.infer<typeof redeemInviteSchema>;
