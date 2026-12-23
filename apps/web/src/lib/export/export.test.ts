import { exerciseSet, lessonPlan5512, tutorLessonPlan } from "@cts/shared/fixtures";
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { fileName } from "./common";
import { lessonPlan5512Docx, tutorLessonPlanDocx } from "./lesson-plan";
import { keyFor, worksheetDocx } from "./worksheet";

async function documentXml(blob: Blob): Promise<string> {
  const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
  return strFromU8(files["word/document.xml"]!);
}

/** Visible text of the document, runs joined. */
function text(xml: string): string {
  return [...xml.matchAll(/<w:t(?: [^>]*)?>([^<]*)<\/w:t>/g)]
    .map((m) => m[1]!)
    .join("")
    .replaceAll("&apos;", "'")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&");
}

describe("worksheet export", () => {
  it("prints every question, A4 page, Times New Roman, answers on their own page", async () => {
    const xml = await documentXml(await worksheetDocx(exerciseSet));
    const body = text(xml);
    expect(xml).toContain('w:w="11906"');
    expect(xml).toContain('w:h="16838"');
    for (const s of [
      "UNIT 1 - LUYỆN TẬP",
      "Choose the best answer",
      "school / I / go / to",
      "→ I wish",
      "My school",
      "don't",
    ]) {
      expect(body).toContain(s);
    }
    // Gaps become dotted lines; the answer key starts on a new page after all questions.
    expect(body).toContain("I …………… breakfast at 6 and …………… at 7.");
    const keyAt = body.indexOf("ĐÁP ÁN VÀ GIẢI THÍCH");
    expect(keyAt).toBeGreaterThan(body.indexOf("Read the sentence aloud."));
    expect(xml).toContain("<w:pageBreakBefore/>");
    // No answer leaks above the key.
    expect(body.slice(0, keyAt)).not.toContain("is playing");
    expect(body.slice(keyAt)).toContain("is playing / 's playing");
  });

  it("uses Times New Roman 13pt by default", async () => {
    const files = unzipSync(new Uint8Array(await (await worksheetDocx(exerciseSet)).arrayBuffer()));
    const styles = strFromU8(files["word/styles.xml"]!);
    expect(styles).toContain('w:ascii="Times New Roman"');
    expect(styles).toMatch(/<w:sz w:val="26"\/>/);
  });

  it("writes short keys", () => {
    const [mcq, , , , , reading, errorId] = exerciseSet.questions;
    expect(keyFor(mcq!)).toBe("B (goes)");
    expect(keyFor(errorId!)).toBe("B (don't) → doesn't");
    expect(keyFor(reading!)).toBe("1. False; 2. B; 3. the library / library");
  });
});

describe("lesson plan export", () => {
  it("has the CV 5512 sections and a 4-step table for each activity", async () => {
    const xml = await documentXml(await lessonPlan5512Docx(lessonPlan5512));
    const body = text(xml);
    const order = [
      "I. MỤC TIÊU",
      "1. Về kiến thức",
      "2. Về năng lực",
      "3. Về phẩm chất",
      "II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU",
      "III. TIẾN TRÌNH DẠY HỌC",
      "Hoạt động 1: Mở đầu",
      "Hoạt động 2.1: Hình thành kiến thức mới",
      "Hoạt động 2.2: Hình thành kiến thức mới",
      "Hoạt động 3: Luyện tập",
      "Hoạt động 4: Vận dụng",
    ];
    const at = order.map((s) => body.indexOf(s));
    expect(at.every((i) => i >= 0)).toBe(true);
    expect([...at].sort((a, b) => a - b)).toEqual(at);
    // 5 activities, each with a), b), c), d) and a table with header + 4 step rows.
    expect(body.match(/a\) Mục tiêu/g)).toHaveLength(5);
    expect(body.match(/d\) Tổ chức thực hiện/g)).toHaveLength(5);
    expect(xml.match(/<w:tbl>/g)).toHaveLength(5);
    expect(body.match(/Bước 4: Kết luận, nhận định/g)).toHaveLength(5);
    // Table rows never split across pages.
    expect(xml).toContain("<w:cantSplit/>");
  });

  it("exports a tutor plan", async () => {
    const body = text(await documentXml(await tutorLessonPlanDocx(tutorLessonPlan)));
    expect(body).toContain("GIÁO ÁN: ÔN THÌ HIỆN TẠI HOÀN THÀNH");
    expect(body).toContain("3. Nội dung mới (30 phút)");
  });

  it("makes safe file names", () => {
    expect(fileName('Unit 1: "My new school"?', "docx")).toBe("Unit 1 My new school.docx");
  });
});
