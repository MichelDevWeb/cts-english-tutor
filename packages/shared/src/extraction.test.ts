import { describe, expect, it } from "vitest";
import { pageGroups } from "./extraction";

describe("pageGroups", () => {
  it("splits consecutive pages into groups of at most `size`", () => {
    expect(pageGroups([1, 2, 3, 4, 5, 6, 7, 8], 6)).toEqual([
      [1, 2, 3, 4, 5, 6],
      [7, 8],
    ]);
  });

  it("starts a new group at a gap, sorts and drops duplicates", () => {
    expect(pageGroups([9, 3, 2, 2, 7, 8], 6)).toEqual([
      [2, 3],
      [7, 8, 9],
    ]);
    expect(pageGroups([])).toEqual([]);
  });
});
