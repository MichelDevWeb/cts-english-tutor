import { stageOfGrade } from "@cts/shared";

const stageLabel = { tieu_hoc: "Tiểu học", thcs: "THCS", thpt: "THPT" } as const;
const grades = Array.from({ length: 12 }, (_, i) => i + 1);

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-3xl font-semibold">CTS English Tutor</h1>
      <p className="mt-2 text-slate-600">
        Khung dự án (task T0.1). Đăng nhập, thư viện tài liệu và trình soạn giáo án sẽ được thêm ở
        các task tiếp theo.
      </p>
      <ul className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {grades.map((grade) => (
          <li key={grade} className="rounded-lg border border-slate-200 p-3">
            <div className="font-medium">Lớp {grade}</div>
            <div className="text-sm text-slate-500">{stageLabel[stageOfGrade(grade)]}</div>
          </li>
        ))}
      </ul>
    </main>
  );
}
