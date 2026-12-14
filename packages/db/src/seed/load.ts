import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { grammarFileSchema, seriesFileSchema, type SeedData } from "./types";

/** Node-only: read and validate every seed JSON file. */
export const SEED_DIR = fileURLToPath(new URL("../../seed", import.meta.url).href);

export function loadSeedData(dir = SEED_DIR): SeedData {
  const seriesDir = join(dir, "series");
  const series = readdirSync(seriesDir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const parsed = seriesFileSchema.safeParse(
        JSON.parse(readFileSync(join(seriesDir, f), "utf8")),
      );
      if (!parsed.success) throw new Error(`Invalid seed file ${f}: ${parsed.error.message}`);
      return parsed.data;
    });
  const grammarPoints = grammarFileSchema.parse(
    JSON.parse(readFileSync(join(dir, "grammar-points.json"), "utf8")),
  );
  return { series, grammarPoints };
}
