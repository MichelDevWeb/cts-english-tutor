import { createClient, type Client, type InStatement } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { migrate } from "drizzle-orm/libsql/migrator";
import { MIGRATIONS_FOLDER } from "../paths";
import * as schema from "../schema";

/**
 * In-memory SQLite with all migrations applied, for tests only.
 * D1 is SQLite with foreign keys enforced, so this mirrors it closely. Like D1, a statement
 * with more than 100 bound parameters fails.
 */
export async function createTestDb() {
  const client = d1ParamLimit(createClient({ url: ":memory:" }));
  await client.execute("PRAGMA foreign_keys = ON");
  const db = drizzle(client, { schema, casing: "snake_case" });
  await migrate(db, { migrationsFolder: MIGRATIONS_FOLDER });
  return { db, client };
}

/** D1 rejects statements that bind more than this many values ("too many SQL variables"). */
export const D1_MAX_PARAMS = 100;

function checkParams(stmt: InStatement): void {
  if (typeof stmt === "object" && Array.isArray(stmt.args) && stmt.args.length > D1_MAX_PARAMS) {
    throw new Error(
      `D1 allows at most ${D1_MAX_PARAMS} bound parameters; this statement has ${stmt.args.length}`,
    );
  }
}

function d1ParamLimit(client: Client): Client {
  return new Proxy(client, {
    get(target, prop, receiver) {
      if (prop === "execute") {
        return (stmt: InStatement, ...rest: unknown[]) => {
          checkParams(stmt);
          return (target.execute as (...a: unknown[]) => unknown)(stmt, ...rest);
        };
      }
      if (prop === "batch") {
        return (stmts: InStatement[], ...rest: unknown[]) => {
          stmts.forEach(checkParams);
          return (target.batch as (...a: unknown[]) => unknown)(stmts, ...rest);
        };
      }
      const value: unknown = Reflect.get(target, prop, receiver);
      return typeof value === "function"
        ? (value as (...a: unknown[]) => unknown).bind(target)
        : value;
    },
  });
}
