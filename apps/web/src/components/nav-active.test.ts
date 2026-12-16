import { expect, test } from "vitest";
import { activeHref } from "./nav-active";

const hrefs = ["/teacher", "/teacher/documents", "/teacher/jobs"];

test("picks the most specific link", () => {
  expect(activeHref("/teacher", hrefs)).toBe("/teacher");
  expect(activeHref("/teacher/documents", hrefs)).toBe("/teacher/documents");
  expect(activeHref("/teacher/documents/abc", hrefs)).toBe("/teacher/documents");
});

test("does not match a path that only shares a prefix", () => {
  expect(activeHref("/teachers", hrefs)).toBeUndefined();
});
