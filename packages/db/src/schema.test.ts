import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { createTestDb } from "./test/pglite";
import {
  contentItems,
  contentVersions,
  documentChunks,
  documentPages,
  grades,
  mastery,
  sourceDocuments,
  srsCards,
  studentProfiles,
  users,
  vocabItems,
} from "./schema";

let ctx: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  ctx = await createTestDb();
}, 60_000);

afterAll(async () => {
  await ctx.client.close();
});

/** Postgres error code of a failed query (drizzle wraps the driver error in `cause`). */
async function pgErrorCode(promise: Promise<unknown>): Promise<string | undefined> {
  try {
    await promise;
    return undefined;
  } catch (err) {
    const e = err as { code?: string; cause?: { code?: string } };
    return e.cause?.code ?? e.code;
  }
}

const FK_VIOLATION = "23503";
const CHECK_VIOLATION = "23514";
const UNIQUE_VIOLATION = "23505";
const MISSING_UUID = "00000000-0000-0000-0000-000000000000";

async function makeTeacher(username: string) {
  const [teacher] = await ctx.db
    .insert(users)
    .values({ role: "teacher", name: "Cô Lan", username })
    .returning();
  return teacher!;
}

describe("schema migrations", () => {
  it("creates every table", async () => {
    const result = await ctx.client.query<{ count: number }>(
      "select count(*)::int as count from information_schema.tables where table_schema = 'public' and table_name <> '__drizzle_migrations'",
    );
    expect(result.rows[0]?.count).toBe(29);
  });

  it("enables pgvector and stores 1024-dim embeddings", async () => {
    const teacher = await makeTeacher("vector-teacher");
    const [doc] = await ctx.db
      .insert(sourceDocuments)
      .values({
        ownerId: teacher.id,
        title: "Unit 1",
        kind: "pdf",
        storageKey: "docs/u1.pdf",
        sha256: "abc",
      })
      .returning();
    await ctx.db.insert(documentChunks).values({
      documentId: doc!.id,
      pageFrom: 1,
      pageTo: 2,
      content: "Getting started",
      embedding: Array.from({ length: 1024 }, (_, i) => (i % 7) / 7),
    });
    const rows = await ctx.db.select().from(documentChunks);
    expect(rows[0]?.embedding).toHaveLength(1024);
  });
});

describe("foreign keys", () => {
  it("rejects a document page for a missing document", async () => {
    const code = await pgErrorCode(
      ctx.db.insert(documentPages).values({ documentId: MISSING_UUID, pageNo: 1 }),
    );
    expect(code).toBe(FK_VIOLATION);
  });

  it("rejects a source document owned by a missing user", async () => {
    const code = await pgErrorCode(
      ctx.db.insert(sourceDocuments).values({
        ownerId: MISSING_UUID,
        title: "x",
        kind: "pdf",
        storageKey: "x",
        sha256: "x",
      }),
    );
    expect(code).toBe(FK_VIOLATION);
  });

  it("rejects a student profile for a missing grade", async () => {
    const teacher = await makeTeacher("fk-teacher");
    const [student] = await ctx.db
      .insert(users)
      .values({ role: "student", name: "Minh", username: "minh-fk" })
      .returning();
    const code = await pgErrorCode(
      ctx.db
        .insert(studentProfiles)
        .values({ userId: student!.id, teacherId: teacher.id, gradeId: MISSING_UUID }),
    );
    expect(code).toBe(FK_VIOLATION);
  });

  it("deletes a teacher's documents and pages when the teacher is deleted", async () => {
    const teacher = await makeTeacher("cascade-teacher");
    const [doc] = await ctx.db
      .insert(sourceDocuments)
      .values({ ownerId: teacher.id, title: "U2", kind: "images", storageKey: "k", sha256: "s2" })
      .returning();
    await ctx.db.insert(documentPages).values({ documentId: doc!.id, pageNo: 1 });

    await ctx.db.delete(users).where(sql`${users.id} = ${teacher.id}`);

    const pages = await ctx.db
      .select()
      .from(documentPages)
      .where(sql`${documentPages.documentId} = ${doc!.id}`);
    expect(pages).toHaveLength(0);
  });

  it("links content items to their current version", async () => {
    const teacher = await makeTeacher("content-teacher");
    const [item] = await ctx.db
      .insert(contentItems)
      .values({ ownerId: teacher.id, type: "lesson_plan", title: "Unit 3 giáo án" })
      .returning();
    expect(item!.status).toBe("draft");
    const [version] = await ctx.db
      .insert(contentVersions)
      .values({ itemId: item!.id, versionNo: 1, body: { sections: [] }, createdBy: "ai" })
      .returning();
    await ctx.db
      .update(contentItems)
      .set({ currentVersionId: version!.id })
      .where(sql`${contentItems.id} = ${item!.id}`);

    const code = await pgErrorCode(
      ctx.db
        .insert(contentVersions)
        .values({ itemId: item!.id, versionNo: 1, body: {}, createdBy: "teacher" }),
    );
    expect(code).toBe(UNIQUE_VIOLATION);
  });
});

describe("check constraints", () => {
  it("only allows grades 1 to 12", async () => {
    expect(await pgErrorCode(ctx.db.insert(grades).values({ level: 13, stage: "thpt" }))).toBe(
      CHECK_VIOLATION,
    );
    expect(await pgErrorCode(ctx.db.insert(grades).values({ level: 0, stage: "tieu_hoc" }))).toBe(
      CHECK_VIOLATION,
    );
  });

  it("requires mastery to target exactly one of grammar point or skill", async () => {
    const [student] = await ctx.db
      .insert(users)
      .values({ role: "student", name: "An", username: "an-mastery" })
      .returning();
    expect(
      await pgErrorCode(ctx.db.insert(mastery).values({ studentId: student!.id, score: 0.5 })),
    ).toBe(CHECK_VIOLATION);
    await ctx.db.insert(mastery).values({ studentId: student!.id, skill: "reading", score: 0.5 });
  });

  it("requires an SRS card to point at exactly one vocab item or question", async () => {
    const teacher = await makeTeacher("srs-teacher");
    const [student] = await ctx.db
      .insert(users)
      .values({ role: "student", name: "Bình", username: "binh-srs" })
      .returning();
    const [vocab] = await ctx.db
      .insert(vocabItems)
      .values({ ownerId: teacher.id, word: "volunteer", meaningVi: "tình nguyện viên" })
      .returning();
    expect(
      await pgErrorCode(
        ctx.db.insert(srsCards).values({ studentId: student!.id, due: new Date() }),
      ),
    ).toBe(CHECK_VIOLATION);
    await ctx.db
      .insert(srsCards)
      .values({ studentId: student!.id, vocabItemId: vocab!.id, due: new Date() });
  });
});
