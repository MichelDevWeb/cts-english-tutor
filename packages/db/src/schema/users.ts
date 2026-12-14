import { check, index, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { baseColumns, inList } from "./common";
import { ROLES } from "./enums";

/**
 * App users. Better Auth (T0.4) attaches its session/account tables to this one.
 * Students usually have a username issued by their teacher and no email.
 */
export const users = sqliteTable(
  "users",
  {
    ...baseColumns,
    role: text({ enum: ROLES }).notNull(),
    name: text().notNull(),
    username: text(),
    email: text(),
  },
  (t) => [
    uniqueIndex("users_username_uq").on(t.username),
    uniqueIndex("users_email_uq").on(t.email),
    index("users_role_idx").on(t.role),
    check("users_role_ck", inList(t.role, ROLES)),
  ],
);

export const ownerId = () =>
  text()
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });
