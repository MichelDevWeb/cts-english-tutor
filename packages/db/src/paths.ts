import { fileURLToPath } from "node:url";

/** Node-only (tests, tooling). Workers never read migrations from disk. */
export const MIGRATIONS_FOLDER = fileURLToPath(new URL("../migrations", import.meta.url).href);
