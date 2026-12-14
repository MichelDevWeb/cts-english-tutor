import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createTestDb } from "./test/sqlite";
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
});

afterAll(() => {
  ctx.client.close();
});

/** SQLite error text of a failed query (drizzle wraps the driver error in `cause`). */
async function sqliteError(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
    return "no error";
  } catch (err) {
    const e = err as { message?: string; cause?: { message?: string } };
    return `${e.message ?? ""} ${e.cause?.message ?? ""}`;
  }
}

const FK = /FOREIGN KEY constraint failed/;
const CHECK = /CHECK constraint failed/;
const UNIQUE = /UNIQUE constraint failed/;
const MISSING_ID = "00000000-0000-0000-0000-000000000000";

async function makeUser(role: "teacher" | "student", username: string) {
  const [user] = await ctx.db.insert(users).values({ role, name: username, username }).returning();
  return user!;
}

describe("schema migrations", () => {
  it("creates every table", async () => {
    const result = await ctx.client.execute(
      "select count(*) as count from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '__drizzle%'",
    );
    expect(Number(result.rows[0]?.count)).toBe(33); // 29 domain tables + 4 auth tables (0002)
  });

  it("enforces foreign keys like D1", async () => {
    const result = await ctx.client.execute("PRAGMA foreign_keys");
    expect(Number(result.rows[0]?.foreign_keys)).toBe(1);
  });

  it("stores chunks with a Vectorize id", async () => {
    const teacher = await makeUser("teacher", "vector-teacher");
    const [doc] = await ctx.db
      .insert(sourceDocuments)
      .values({
        ownerId: teacher.id,
        title: "Unit 1",
        kind: "pdf",
        storageKey: "u1.pdf",
        sha256: "a",
      })
      .returning();
    await ctx.db.insert(documentChunks).values({
      documentId: doc!.id,
      pageFrom: 1,
      pageTo: 2,
      content: "Getting started",
      vectorId: "chunk-1",
    });
    const rows = await ctx.db.select().from(documentChunks);
    expect(rows[0]?.vectorId).toBe("chunk-1");
    expect(rows[0]?.createdAt).toBeInstanceOf(Date);
  });
});

describe("foreign keys", () => {
  it("rejects a document page for a missing document", async () => {
    expect(
      await sqliteError(ctx.db.insert(documentPages).values({ documentId: MISSING_ID, pageNo: 1 })),
    ).toMatch(FK);
  });

  it("rejects a source document owned by a missing user", async () => {
    expect(
      await sqliteError(
        ctx.db.insert(sourceDocuments).values({
          ownerId: MISSING_ID,
          title: "x",
          kind: "pdf",
          storageKey: "x",
          sha256: "x",
        }),
      ),
    ).toMatch(FK);
  });

  it("rejects a student profile for a missing grade", async () => {
    const teacher = await makeUser("teacher", "fk-teacher");
    const student = await makeUser("student", "minh-fk");
    expect(
      await sqliteError(
        ctx.db
          .insert(studentProfiles)
          .values({ userId: student.id, teacherId: teacher.id, gradeId: MISSING_ID }),
      ),
    ).toMatch(FK);
  });

  it("deletes a teacher's documents and pages when the teacher is deleted", async () => {
    const teacher = await makeUser("teacher", "cascade-teacher");
    const [doc] = await ctx.db
      .insert(sourceDocuments)
      .values({ ownerId: teacher.id, title: "U2", kind: "images", storageKey: "k", sha256: "s2" })
      .returning();
    await ctx.db.insert(documentPages).values({ documentId: doc!.id, pageNo: 1 });

    await ctx.db.delete(users).where(eq(users.id, teacher.id));

    const pages = await ctx.db
      .select()
      .from(documentPages)
      .where(eq(documentPages.documentId, doc!.id));
    expect(pages).toHaveLength(0);
  });

  it("links content items to versions and keeps version numbers unique", async () => {
    const teacher = await makeUser("teacher", "content-teacher");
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
      .where(eq(contentItems.id, item!.id));

    expect(
      await sqliteError(
        ctx.db
          .insert(contentVersions)
          .values({ itemId: item!.id, versionNo: 1, body: {}, createdBy: "teacher" }),
      ),
    ).toMatch(UNIQUE);
  });
});

describe("check constraints", () => {
  it("only allows grades 1 to 12", async () => {
    expect(await sqliteError(ctx.db.insert(grades).values({ level: 13, stage: "thpt" }))).toMatch(
      CHECK,
    );
    expect(
      await sqliteError(ctx.db.insert(grades).values({ level: 0, stage: "tieu_hoc" })),
    ).toMatch(CHECK);
  });

  it("rejects values outside a column's list", async () => {
    expect(
      await sqliteError(
        ctx.client.execute(
          "insert into users (id, created_at, updated_at, role, name) values ('x', 0, 0, 'hacker', 'x')",
        ),
      ),
    ).toMatch(CHECK);
  });

  it("requires mastery to target exactly one of grammar point or skill", async () => {
    const student = await makeUser("student", "an-mastery");
    expect(
      await sqliteError(ctx.db.insert(mastery).values({ studentId: student.id, score: 0.5 })),
    ).toMatch(CHECK);
    await ctx.db.insert(mastery).values({ studentId: student.id, skill: "reading", score: 0.5 });
  });

  it("requires an SRS card to point at exactly one vocab item or question", async () => {
    const teacher = await makeUser("teacher", "srs-teacher");
    const student = await makeUser("student", "binh-srs");
    const [vocab] = await ctx.db
      .insert(vocabItems)
      .values({ ownerId: teacher.id, word: "volunteer", meaningVi: "tình nguyện viên" })
      .returning();
    expect(
      await sqliteError(ctx.db.insert(srsCards).values({ studentId: student.id, due: new Date() })),
    ).toMatch(CHECK);
    await ctx.db
      .insert(srsCards)
      .values({ studentId: student.id, vocabItemId: vocab!.id, due: new Date() });
  });

  it("keeps updated_at moving on update", async () => {
    const user = await makeUser("teacher", "timestamps");
    await new Promise((r) => setTimeout(r, 5));
    const [updated] = await ctx.db
      .update(users)
      .set({ name: "Cô Hoa" })
      .where(eq(users.id, user.id))
      .returning();
    expect(updated!.updatedAt.getTime()).toBeGreaterThan(user.updatedAt.getTime());
  });
});
