import type { DocumentView, UploadPlan } from "@cts/shared";
import { describe, expect, it } from "vitest";
import { signUploadToken, verifyUploadToken } from "./lib/upload-token";
import { fileMeta, pdfBytes, putFile, seedUnits, uploadDocument } from "./test/documents";
import { createHarness } from "./test/harness";

async function setup() {
  const h = await createHarness();
  const teacher = await h.staff("teacher", "t@example.com");
  const units = await seedUnits(h);
  return { ...h, teacher, ...units };
}

describe("document upload", () => {
  it("uploads a PDF tagged with grade and Unit, then lists and serves it", async () => {
    const s = await setup();
    const bytes = pdfBytes("hello");
    const doc = await uploadDocument(s, s.teacher.cookie, [bytes], { unitId: s.unit6a.id });
    expect(doc).toMatchObject({
      kind: "pdf",
      status: "uploaded",
      gradeLevel: 6,
      unitId: s.unit6a.id,
      unitNumber: 1,
      unitTitle: "My new school",
      fileCount: 1,
      sizeBytes: bytes.byteLength,
    });

    const list = await s.call("GET", "/documents", { cookie: s.teacher.cookie });
    expect(((await list.json()) as { documents: DocumentView[] }).documents).toHaveLength(1);

    const file = await s.call("GET", `/documents/${doc.id}/files/0`, { cookie: s.teacher.cookie });
    expect(file.status).toBe(200);
    expect(file.headers.get("content-type")).toBe("application/pdf");
    expect(new Uint8Array(await file.arrayBuffer())).toEqual(bytes);
    expect(
      (await s.call("GET", `/documents/${doc.id}/files/1`, { cookie: s.teacher.cookie })).status,
    ).toBe(404);
  });

  it("uploads several images as one document with one page per image", async () => {
    const s = await setup();
    const pages = [pdfBytes("p1"), pdfBytes("p2"), pdfBytes("p3")];
    const doc = await uploadDocument(s, s.teacher.cookie, pages, { kind: "images" });
    expect(doc).toMatchObject({ kind: "images", pageCount: 3, fileCount: 3, unitId: null });
    const second = await s.call("GET", `/documents/${doc.id}/files/1`, {
      cookie: s.teacher.cookie,
    });
    expect(new Uint8Array(await second.arrayBuffer())).toEqual(pages[1]);
  });

  it("recognises a duplicate by hash before any byte is uploaded", async () => {
    const s = await setup();
    const bytes = pdfBytes("same");
    const first = await uploadDocument(s, s.teacher.cookie, [bytes], { title: "Bản 1" });
    const again = await s.call("POST", "/documents/uploads", {
      cookie: s.teacher.cookie,
      body: { title: "Bản 2", kind: "pdf", gradeLevel: 6, files: [await fileMeta(bytes)] },
    });
    expect(again.status).toBe(409);
    expect(await again.json()).toEqual({
      error: "duplicate",
      document: { id: first.id, title: "Bản 1" },
    });
  });

  it("another teacher may upload the same file (duplicates are per owner)", async () => {
    const s = await setup();
    const other = await s.staff("teacher", "o@example.com");
    const bytes = pdfBytes("shared");
    await uploadDocument(s, s.teacher.cookie, [bytes]);
    await expect(uploadDocument(s, other.cookie, [bytes])).resolves.toMatchObject({
      status: "uploaded",
    });
  });

  it("rejects bytes that do not match the announced hash or size", async () => {
    const s = await setup();
    const bytes = pdfBytes("real");
    const res = await s.call("POST", "/documents/uploads", {
      cookie: s.teacher.cookie,
      body: { title: "x", kind: "pdf", gradeLevel: 6, files: [await fileMeta(bytes)] },
    });
    const plan = (await res.json()) as UploadPlan;
    const forged = pdfBytes("fake");
    expect((await putFile(s, plan.uploads[0]!.url, forged)).status).toBe(400);
    expect((await putFile(s, plan.uploads[0]!.url, bytes, bytes.byteLength + 1)).status).toBe(400);
    expect(s.files.objects.size).toBe(0);
  });

  it("will not record a document whose files are not all in storage", async () => {
    const s = await setup();
    const pages = [pdfBytes("a"), pdfBytes("b")];
    const meta = await Promise.all(pages.map((p) => fileMeta(p, "image/png")));
    const body = { title: "x", kind: "images", gradeLevel: 6, files: meta };
    const plan = (await (
      await s.call("POST", "/documents/uploads", { cookie: s.teacher.cookie, body })
    ).json()) as UploadPlan;
    await putFile(s, plan.uploads[0]!.url, pages[0]!);
    const done = await s.call("POST", "/documents", {
      cookie: s.teacher.cookie,
      body: { ...body, uploadId: plan.uploadId },
    });
    expect(done.status).toBe(409);
    expect(((await done.json()) as { error: string }).error).toBe("upload_incomplete");
  });

  it("validates kind, size, type and Unit", async () => {
    const s = await setup();
    const m = await fileMeta(pdfBytes("v"));
    const post = (body: unknown) =>
      s.call("POST", "/documents/uploads", { cookie: s.teacher.cookie, body });
    const base = { title: "x", kind: "pdf", gradeLevel: 6 };
    expect((await post({ ...base, files: [m, m] })).status).toBe(400);
    expect((await post({ ...base, files: [{ ...m, size: 100_000_001 }] })).status).toBe(400);
    expect((await post({ ...base, files: [{ ...m, contentType: "text/html" }] })).status).toBe(400);
    expect((await post({ ...base, kind: "images", files: [m] })).status).toBe(400);
    expect((await post({ ...base, files: [{ ...m, sha256: "abc" }] })).status).toBe(400);
    expect((await post({ ...base, gradeLevel: 13, files: [m] })).status).toBe(400);
    // Unit of grade 7 on a grade-6 document
    expect((await post({ ...base, unitId: s.unit7.id, files: [m] })).status).toBe(400);
    expect((await post({ ...base, files: [m] })).status).toBe(201);
  });

  it("searches by title and filters by grade and Unit", async () => {
    const s = await setup();
    const c = s.teacher.cookie;
    await uploadDocument(s, c, [pdfBytes("1")], { title: "Unit 1 Getting Started" });
    await uploadDocument(s, c, [pdfBytes("2")], {
      title: "Đề kiểm tra giữa kỳ",
      unitId: s.unit6b.id,
    });
    await uploadDocument(s, c, [pdfBytes("3")], { title: "Hobbies worksheet", gradeLevel: 7 });
    const titles = async (query: string) =>
      (
        (await (await s.call("GET", `/documents?${query}`, { cookie: c })).json()) as {
          documents: DocumentView[];
        }
      ).documents.map((d) => d.title);

    expect(await titles("q=getting")).toEqual(["Unit 1 Getting Started"]);
    expect(await titles(`q=${encodeURIComponent("kiểm tra")}`)).toEqual(["Đề kiểm tra giữa kỳ"]);
    expect(await titles("q=50%25")).toEqual([]);
    expect((await titles("gradeLevel=6")).sort()).toEqual([
      "Unit 1 Getting Started",
      "Đề kiểm tra giữa kỳ",
    ]);
    expect(await titles(`unitId=${s.unit6b.id}`)).toEqual(["Đề kiểm tra giữa kỳ"]);
    expect(await titles("status=ready")).toEqual([]);
    expect((await s.call("GET", "/documents?gradeLevel=0", { cookie: c })).status).toBe(400);
  });

  it("lists the Units of a grade for the picker", async () => {
    const s = await setup();
    const res = await s.call("GET", "/curriculum/units?gradeLevel=6", { cookie: s.teacher.cookie });
    const { units } = (await res.json()) as { units: { number: number; title: string }[] };
    expect(units.map((u) => u.number)).toEqual([1, 2]);
    expect(
      (await s.call("GET", "/curriculum/units?gradeLevel=x", { cookie: s.teacher.cookie })).status,
    ).toBe(400);
  });
});

describe("upload tokens", () => {
  const claims = {
    ownerId: "u1",
    uploadId: "00000000-0000-4000-8000-000000000000",
    index: 0,
    sha256: "a".repeat(64),
    size: 10,
    contentType: "application/pdf",
    exp: 2_000,
  };

  it("round-trips, and rejects expired, tampered or foreign tokens", async () => {
    const token = await signUploadToken(claims, "k1");
    expect(await verifyUploadToken(token, "k1", 1_000)).toEqual(claims);
    expect(await verifyUploadToken(token, "k1", 2_000)).toBeNull();
    expect(await verifyUploadToken(token, "k2", 1_000)).toBeNull();
    const [payload, sig] = token.split(".");
    const other = await signUploadToken({ ...claims, size: 11 }, "k1");
    expect(await verifyUploadToken(`${other.split(".")[0]}.${sig}`, "k1", 1_000)).toBeNull();
    expect(await verifyUploadToken(`${payload}.${sig}.x`, "k1", 1_000)).toBeNull();
    expect(await verifyUploadToken("garbage", "k1", 1_000)).toBeNull();
  });
});
