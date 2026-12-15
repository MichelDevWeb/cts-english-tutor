import { describe, expect, it } from "vitest";
import {
  completeUploadSchema,
  createUploadSchema,
  documentKindForFiles,
  documentSha256,
  sha256Hex,
  titleFromFileName,
} from "./documents";

const pdf = { type: "application/pdf", size: 40_000_000 };
const jpg = { type: "image/jpeg", size: 3_000_000 };

describe("documentKindForFiles", () => {
  it("accepts one PDF or only images", () => {
    expect(documentKindForFiles([pdf])).toBe("pdf");
    expect(documentKindForFiles([jpg, jpg, { type: "image/heic", size: 1 }])).toBe("images");
    expect(documentKindForFiles([jpg])).toBe("images");
  });
  it("refuses mixes, two PDFs, other types and oversized files", () => {
    expect(documentKindForFiles([])).toBeNull();
    expect(documentKindForFiles([pdf, pdf])).toBeNull();
    expect(documentKindForFiles([pdf, jpg])).toBeNull();
    expect(documentKindForFiles([{ type: "text/plain", size: 1 }])).toBeNull();
    expect(documentKindForFiles([{ ...pdf, size: 100_000_001 }])).toBeNull();
    expect(documentKindForFiles([{ ...jpg, size: 20_000_001 }])).toBeNull();
  });
});

describe("hashes", () => {
  it("hashes bytes as lowercase hex", async () => {
    expect(await sha256Hex(new TextEncoder().encode("abc"))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });
  it("a one-file document has the file's hash; several files hash their ordered hashes", async () => {
    const a = "a".repeat(64);
    const b = "b".repeat(64);
    expect(await documentSha256([a])).toBe(a);
    const ab = await documentSha256([a, b]);
    expect(ab).toMatch(/^[0-9a-f]{64}$/);
    expect(ab).not.toBe(await documentSha256([b, a]));
  });
});

describe("upload schemas", () => {
  const file = { sha256: "c".repeat(64), size: 10, contentType: "application/pdf" };
  it("accepts a valid PDF upload and requires an upload id to complete", () => {
    const input = { title: " Unit 1 ", kind: "pdf", gradeLevel: 6, files: [file] };
    expect(createUploadSchema.parse(input).title).toBe("Unit 1");
    expect(completeUploadSchema.safeParse(input).success).toBe(false);
    expect(
      completeUploadSchema.safeParse({ ...input, uploadId: crypto.randomUUID() }).success,
    ).toBe(true);
  });
});

describe("titleFromFileName", () => {
  it("drops the extension and separators", () => {
    expect(titleFromFileName("Unit_1-Getting_Started.pdf")).toBe("Unit 1 Getting Started");
  });
});
