import type { LessonActivity, LessonPlan5512, TutorLessonPlan } from "@cts/shared";
import type { Paragraph } from "docx";
import {
  AlignmentType,
  BorderStyle,
  Table,
  TableCell,
  TableRow,
  VerticalMergeType,
  WidthType,
} from "docx";
import { bullets, CM, heading, para, run, TEXT_WIDTH, toBlob } from "./common";

const thin = { style: BorderStyle.SINGLE, size: 4, color: "000000" };
const borders = { top: thin, bottom: thin, left: thin, right: thin };

function cell(
  children: Paragraph[],
  width: number,
  opts: { merge?: "restart" | "continue"; shade?: boolean } = {},
) {
  return new TableCell({
    children,
    width: { size: width, type: WidthType.DXA },
    borders,
    margins: { top: 60, bottom: 60, left: 100, right: 100 },
    verticalMerge:
      opts.merge === "restart"
        ? VerticalMergeType.RESTART
        : opts.merge === "continue"
          ? VerticalMergeType.CONTINUE
          : undefined,
    shading: opts.shade ? { fill: "EDEDED" } : undefined,
  });
}

/**
 * d) Tổ chức thực hiện as the usual 2-column table: the four steps on the left, the expected
 * product (c) on the right, merged down all rows. Rows are not split across pages.
 */
function organizationTable(a: LessonActivity): Table {
  const left = Math.round(TEXT_WIDTH * 0.62);
  const right = TEXT_WIDTH - left;
  const steps: [string, string][] = [
    ["Bước 1: Chuyển giao nhiệm vụ", a.organization.assign],
    ["Bước 2: Thực hiện nhiệm vụ", a.organization.perform],
    ["Bước 3: Báo cáo, thảo luận", a.organization.report],
    ["Bước 4: Kết luận, nhận định", a.organization.conclude],
  ];
  return new Table({
    width: { size: TEXT_WIDTH, type: WidthType.DXA },
    columnWidths: [left, right],
    rows: [
      new TableRow({
        tableHeader: true,
        cantSplit: true,
        children: [
          cell(
            [
              para([run("Hoạt động của giáo viên và học sinh", { bold: true })], {
                align: AlignmentType.CENTER,
              }),
            ],
            left,
            { shade: true },
          ),
          cell(
            [para([run("Sản phẩm dự kiến", { bold: true })], { align: AlignmentType.CENTER })],
            right,
            { shade: true },
          ),
        ],
      }),
      ...steps.map(
        ([label, text], i) =>
          new TableRow({
            cantSplit: true,
            children: [
              cell([para([run(label, { bold: true })]), para(text)], left),
              cell(i === 0 ? [para(a.product)] : [para("")], right, {
                merge: i === 0 ? "restart" : "continue",
              }),
            ],
          }),
      ),
    ],
  });
}

function activity(label: string, a: LessonActivity): (Paragraph | Table)[] {
  const minutes = a.durationMinutes ? ` (${a.durationMinutes} phút)` : "";
  return [
    heading(`${label}${minutes}`),
    para([run(a.title, { italics: true })], { keepNext: true }),
    para([run("a) Mục tiêu: ", { bold: true })], { keepNext: true }),
    ...bullets(a.objectives),
    para([run("b) Nội dung: ", { bold: true }), run(a.content)]),
    para([run("c) Sản phẩm: ", { bold: true }), run(a.product)]),
    para([run("d) Tổ chức thực hiện:", { bold: true })], { keepNext: true }),
    organizationTable(a),
  ];
}

/** Giáo án theo Công văn 5512, phụ lục IV. */
export async function lessonPlan5512Docx(plan: LessonPlan5512): Promise<Blob> {
  const { info, objectives, materials, activities } = plan;
  const headerLines = [
    info.school && `Trường: ${info.school}`,
    info.department && `Tổ: ${info.department}`,
    `Họ và tên giáo viên: ${info.teacher ?? "……………………………"}`,
  ].filter((x): x is string => Boolean(x));
  const children: (Paragraph | Table)[] = [
    ...headerLines.map((l) => para(l)),
    para([run(`TÊN BÀI DẠY: ${info.lessonTitle.toUpperCase()}`, { bold: true })], {
      align: AlignmentType.CENTER,
      before: 200,
    }),
    ...(info.unitTitle
      ? [para([run(info.unitTitle, { bold: true })], { align: AlignmentType.CENTER })]
      : []),
    para(`Môn học: Tiếng Anh; lớp: ${info.grade}`, { align: AlignmentType.CENTER }),
    para(`Thời gian thực hiện: (${info.periods} tiết)`, {
      align: AlignmentType.CENTER,
      after: 200,
    }),
    heading("I. MỤC TIÊU"),
    heading("1. Về kiến thức", 60),
    ...bullets(objectives.knowledge),
    heading("2. Về năng lực", 60),
    para([run("- Năng lực chung:", { italics: true })], { indent: CM / 2 }),
    ...bullets(objectives.competences.general, CM),
    para([run("- Năng lực đặc thù:", { italics: true })], { indent: CM / 2 }),
    ...bullets(objectives.competences.specific, CM),
    heading("3. Về phẩm chất", 60),
    ...bullets(objectives.qualities),
    heading("II. THIẾT BỊ DẠY HỌC VÀ HỌC LIỆU"),
    para("1. Giáo viên:", { keepNext: true }),
    ...bullets(materials.teacher),
    ...(materials.students.length
      ? [para("2. Học sinh:", { keepNext: true }), ...bullets(materials.students)]
      : []),
    heading("III. TIẾN TRÌNH DẠY HỌC"),
    ...activity("1. Hoạt động 1: Mở đầu", activities.warmUp),
    ...activities.newKnowledge.flatMap((a, i) =>
      activity(`2.${i + 1}. Hoạt động 2.${i + 1}: Hình thành kiến thức mới`, a),
    ),
    ...activity("3. Hoạt động 3: Luyện tập", activities.practice),
    ...activity("4. Hoạt động 4: Vận dụng", activities.application),
    ...(plan.homework.length ? [heading("IV. HƯỚNG DẪN VỀ NHÀ"), ...bullets(plan.homework)] : []),
  ];
  return toBlob([{ children }], info.lessonTitle);
}

/** Giáo án gia sư 1-1: shorter sections with steps. */
export async function tutorLessonPlanDocx(plan: TutorLessonPlan): Promise<Blob> {
  const section = (title: string, s: TutorLessonPlan["review"]) => [
    heading(`${title}${s.durationMinutes ? ` (${s.durationMinutes} phút)` : ""}`),
    ...bullets(s.steps),
  ];
  const children = [
    para([run(`GIÁO ÁN: ${plan.info.lessonTitle.toUpperCase()}`, { bold: true })], {
      align: AlignmentType.CENTER,
    }),
    para(
      `Lớp ${plan.info.grade}${plan.info.unitTitle ? ` · ${plan.info.unitTitle}` : ""} · ${plan.info.durationMinutes} phút`,
      {
        align: AlignmentType.CENTER,
        after: 200,
      },
    ),
    heading("1. Mục tiêu buổi học"),
    ...bullets(plan.goals),
    ...section("2. Ôn bài cũ", plan.review),
    ...section("3. Nội dung mới", plan.newContent),
    ...section("4. Luyện tập", plan.practice),
    ...(plan.homework.length ? [heading("5. Bài về nhà"), ...bullets(plan.homework)] : []),
    ...(plan.notesForStudent ? [heading("Ghi chú"), para(plan.notesForStudent)] : []),
  ];
  return toBlob([{ children }], plan.info.lessonTitle);
}
