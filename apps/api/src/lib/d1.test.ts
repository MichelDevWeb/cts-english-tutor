import { describe, expect, it } from "vitest";
import { chunkRows } from "./d1";

describe("chunkRows", () => {
  it("keeps each statement under 100 parameters", () => {
    const rows = Array.from({ length: 100 }, (_, i) => i);
    const chunks = chunkRows(rows, 9);
    expect(chunks.every((c) => c.length * 9 <= 100)).toBe(true);
    expect(chunks.flat()).toEqual(rows);
    expect(chunkRows([], 4)).toEqual([]);
    expect(chunkRows([1, 2], 200)).toEqual([[1], [2]]);
  });
});
