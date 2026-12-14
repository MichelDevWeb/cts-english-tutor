import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { MIGRATIONS_FOLDER } from "./paths";

const url = process.env.DATABASE_URL ?? "postgres://postgres:postgres@localhost:5432/cts";
const client = postgres(url, { max: 1 });

await migrate(drizzle(client), { migrationsFolder: MIGRATIONS_FOLDER });
console.log("Migrations applied");
await client.end();
