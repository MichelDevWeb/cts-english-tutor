import { z } from "zod";
import { gradeLevelSchema } from "./curriculum";

/** Student usernames: lowercase letters, digits, dot, underscore; 3-30 chars. */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_.]{3,30}$/, "Tên đăng nhập gồm 3-30 ký tự a-z, 0-9, dấu chấm hoặc gạch dưới");

export const passwordSchema = z.string().min(8, "Mật khẩu tối thiểu 8 ký tự").max(128);

export const createTeacherSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().toLowerCase(),
  password: passwordSchema,
});
export type CreateTeacherInput = z.infer<typeof createTeacherSchema>;

export const updateTeacherSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    password: passwordSchema.optional(),
  })
  .refine((v) => v.name !== undefined || v.password !== undefined, {
    message: "Provide name or password",
  });
export type UpdateTeacherInput = z.infer<typeof updateTeacherSchema>;

export const createStudentSchema = z.object({
  name: z.string().trim().min(1).max(100),
  username: usernameSchema,
  password: passwordSchema,
  gradeLevel: gradeLevelSchema,
});
export type CreateStudentInput = z.infer<typeof createStudentSchema>;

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
