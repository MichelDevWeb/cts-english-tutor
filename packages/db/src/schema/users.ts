import { index, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { baseColumns } from "./common";
import { roleEnum } from "./enums";

/**
 * App users. Better Auth (T0.4) attaches its session/account tables to this one.
 * Students usually have a username issued by their teacher and no email.
 */
export const users = pgTable(
  "users",
  {
    ...baseColumns,
    role: roleEnum().notNull(),
    name: text().notNull(),
    username: text(),
    email: text(),
  },
  (t) => [
    uniqueIndex("users_username_uq").on(t.username),
    uniqueIndex("users_email_uq").on(t.email),
    index("users_role_idx").on(t.role),
  ],
);

export const ownerId = () =>
  uuid()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });
