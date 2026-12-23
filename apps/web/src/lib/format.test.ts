import { describe, expect, it } from "vitest";
import { vietnamLocalToIso } from "./format";

describe("vietnamLocalToIso", () => {
  it("reads a datetime-local value as Vietnam time", () => {
    expect(new Date(vietnamLocalToIso("2026-12-31T23:59")).toISOString()).toBe(
      "2026-12-31T16:59:00.000Z",
    );
  });
});
