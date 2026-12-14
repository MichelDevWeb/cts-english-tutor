import { defineConfig } from "drizzle-kit";

// Migrations are generated here and applied to Cloudflare D1 with
// `wrangler d1 migrations apply` (see apps/api/wrangler.jsonc, migrations_dir).
export default defineConfig({
  dialect: "sqlite",
  schema: "./src/schema/index.ts",
  out: "./migrations",
  casing: "snake_case",
});
