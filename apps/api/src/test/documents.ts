import { schema } from "@cts/db";
import { sha256Hex, type DocumentView, type UploadPlan } from "@cts/shared";
import type { createHarness } from "./harness";

type Harness = Awaited<ReturnType<typeof createHarness>>;

/** One textbook with Units 1 and 2 for grade 6, and one for grade 7. */
export async function seedUnits(h: Harness) {
  const [series] = await h.db
    .insert(schema.textbookSeries)
    .values({ code: "gs", name: "Global Success" })
    .returning();
  const [book6] = await h.db
    .insert(schema.textbooks)
    .values({ seriesId: series!.id, gradeId: "grade:6", title: "Tiếng Anh 6" })
    .returning();
  const [book7] = await h.db
    .insert(schema.textbooks)
    .values({ seriesId: series!.id, gradeId: "grade:7", title: "Tiếng Anh 7" })
    .returning();
  const [u1, u2, u7] = await h.db
    .insert(schema.units)
    .values([
      { textbookId: book6!.id, number: 1, title: "My new school" },
      { textbookId: book6!.id, number: 2, title: "My house" },
      { textbookId: book7!.id, number: 1, title: "Hobbies" },
    ])
    .returning();
  return { unit6a: u1!, unit6b: u2!, unit7: u7! };
}

export function pdfBytes(text: string): Uint8Array<ArrayBuffer> {
  return new TextEncoder().encode(`%PDF-1.7\n${text}\n%%EOF`);
}

export async function fileMeta(bytes: Uint8Array<ArrayBuffer>, contentType = "application/pdf") {
  return { sha256: await sha256Hex(bytes), size: bytes.byteLength, contentType };
}

/** PUT bytes to an upload URL from a plan (relative URLs go to the app). */
export async function putFile(
  h: Harness,
  url: string,
  bytes: Uint8Array<ArrayBuffer>,
  size?: number,
) {
  return h.app.request(`http://localhost:8787${url}`, {
    method: "PUT",
    headers: {
      "content-type": "application/octet-stream",
      "content-length": String(size ?? bytes.byteLength),
    },
    body: bytes,
  });
}

/** Full upload: plan, PUT every file, complete. Returns the created document. */
export async function uploadDocument(
  h: Harness,
  cookie: string,
  files: Uint8Array<ArrayBuffer>[],
  opts: { title?: string; kind?: "pdf" | "images"; gradeLevel?: number; unitId?: string } = {},
): Promise<DocumentView> {
  const kind = opts.kind ?? "pdf";
  const meta = await Promise.all(
    files.map((f) => fileMeta(f, kind === "pdf" ? "application/pdf" : "image/jpeg")),
  );
  const body = {
    title: opts.title ?? "Unit 1 - Getting started",
    kind,
    gradeLevel: opts.gradeLevel ?? 6,
    unitId: opts.unitId,
    files: meta,
  };
  const planRes = await h.call("POST", "/documents/uploads", { cookie, body });
  if (planRes.status !== 201) throw new Error(`plan failed: ${planRes.status}`);
  const plan = (await planRes.json()) as UploadPlan;
  for (const [i, u] of plan.uploads.entries()) {
    const res = await putFile(h, u.url, files[i]!);
    if (res.status !== 204) throw new Error(`put failed: ${res.status}`);
  }
  const done = await h.call("POST", "/documents", {
    cookie,
    body: { ...body, uploadId: plan.uploadId },
  });
  if (done.status !== 201) throw new Error(`complete failed: ${done.status}`);
  return ((await done.json()) as { document: DocumentView }).document;
}
