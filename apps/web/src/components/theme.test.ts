import { readFileSync } from "node:fs";
import { colors } from "@cts/shared";
import { expect, it } from "vitest";

it("globals.css has the same colours as the shared theme", () => {
  const css = readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  const tokens = [...css.matchAll(/--color-([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1], m[2]]);
  expect(Object.fromEntries(tokens)).toEqual(colors);
});
