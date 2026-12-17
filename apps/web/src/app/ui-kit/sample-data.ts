import type { ContentReviewProps } from "@/components/templates/content-review";
import type { ExamListProps } from "@/components/templates/exam-list";
import type { StudentTodayProps } from "@/components/templates/student-today";
import type { UnitPathProps } from "@/components/templates/unit-path";

/** Invented data for /ui-kit. Never import this from a real page. */
const href = "/ui-kit";

export const unitPath: UnitPathProps = {
  grades: Array.from({ length: 12 }, (_, i) => ({ level: i + 1, href, current: i === 5 })),
  units: [
    { number: 1, title: "My New School", done: 7, total: 7, href, current: false },
    { number: 2, title: "My House", done: 3, total: 7, href, current: true },
    { number: 3, title: "My Friends", done: 0, total: 7, href, current: false },
  ],
  lessons: [
    "Getting Started",
    "A Closer Look 1",
    "A Closer Look 2",
    "Communication",
    "Skills 1",
    "Skills 2",
    "Looking Back & Project",
  ].map((title, i) => ({ title, minutes: 15, done: i < 3, href })),
};

export const exams: ExamListProps["exams"] = [
  {
    id: "1",
    title: "Giữa kỳ 1, đề 1",
    level: { label: "Cơ bản", tone: "primary" },
    minutes: 45,
    points: 10,
    bestScore: 8.5,
    href,
  },
  {
    id: "2",
    title: "Giữa kỳ 1, đề 2",
    level: { label: "Nâng cao", tone: "accent" },
    minutes: 45,
    points: 10,
    bestScore: null,
    href,
  },
];

export const studentToday: StudentTodayProps = {
  tasks: [
    { title: "Từ vựng Unit 2", detail: "10 từ về ngôi nhà", done: true, href },
    { title: "Nghe: My House", detail: "5 câu hỏi", done: false, href },
  ],
  streak: { days: 3, week: [true, true, true, false, false, false, false] },
  leaderboard: [
    { name: "Bạn A", points: 120, isMe: false },
    { name: "Bạn B (em)", points: 95, isMe: true },
    { name: "Bạn C", points: 80, isMe: false },
  ],
};

export const review: Omit<ContentReviewProps, "actions"> = {
  title: "Giáo án Unit 2: Getting Started",
  status: { label: "Chờ soát", tone: "accent" },
  sections: [
    {
      heading: "I. Mục tiêu",
      body: "Học sinh gọi tên được các phòng trong nhà và đồ vật quen thuộc.",
      sources: [{ document: "Tài liệu mẫu", page: 16 }],
    },
    {
      heading: "III. Tiến trình: Mở đầu",
      body: "a) Mục tiêu\nb) Nội dung\nc) Sản phẩm\nd) Tổ chức thực hiện",
      sources: [
        { document: "Tài liệu mẫu", page: 16 },
        { document: "Tài liệu mẫu", page: 17 },
      ],
    },
  ],
};
