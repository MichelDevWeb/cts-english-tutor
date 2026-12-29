import type { BatchItem } from "drizzle-orm/batch";
import { drizzle } from "drizzle-orm/d1";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import * as schema from "./schema";

/** Drizzle client over a Cloudflare D1 binding (env.DB in Workers). */
export function createDb(d1: D1Database): Db {
  return drizzle(d1, { schema, casing: "snake_case" });
}

/** Any async SQLite Drizzle database with our schema: D1 in Workers, libsql in tests. */
export type Db = BaseSQLiteDatabase<"async", unknown, typeof schema> & {
  /** Runs the statements in one transaction (D1 has no interactive transactions). */
  batch(statements: [BatchItem<"sqlite">, ...BatchItem<"sqlite">[]]): Promise<unknown[]>;
};
