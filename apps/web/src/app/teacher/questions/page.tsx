import { DIFFICULTIES, listQuestionsQuerySchema, QUESTION_TYPES } from "@cts/shared";
import { PageHeader } from "@/components/page-header";
import { buttonClass, Card, EmptyState, inputClass } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { QuestionPicker } from "./question-picker";

const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);
const STATUSES = ["draft", "approved", "archived"] as const;

function param(v: string | string[] | undefined): string | undefined {
  return typeof v === "string" && v ? v : undefined;
}

export default async function QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = listQuestionsQuerySchema.safeParse({
    gradeLevel: param(raw.gradeLevel),
    type: param(raw.type),
    difficulty: param(raw.difficulty),
    status: param(raw.status),
  });
  const query = parsed.success ? parsed.data : {};
  const { questions } = await (await serverApi()).listQuestions(query);

  return (
    <>
      <PageHeader title={t.bank.title} intro={t.bank.intro} pose="think" />
      <form method="get" className="flex flex-wrap items-center gap-3">
        <select
          name="gradeLevel"
          defaultValue={query.gradeLevel ?? ""}
          aria-label={t.documents.grade}
          className={inputClass}
        >
          <option value="">{t.documents.allGrades}</option>
          {GRADES.map((g) => (
            <option key={g} value={g}>
              {t.documents.grade} {g}
            </option>
          ))}
        </select>
        <select
          name="type"
          defaultValue={query.type ?? ""}
          aria-label={t.bank.type}
          className={inputClass}
        >
          <option value="">
            {t.bank.type}: {t.bank.all}
          </option>
          {QUESTION_TYPES.map((x) => (
            <option key={x} value={x}>
              {t.bank.types[x]}
            </option>
          ))}
        </select>
        <select
          name="difficulty"
          defaultValue={query.difficulty ?? ""}
          aria-label={t.bank.difficulty}
          className={inputClass}
        >
          <option value="">
            {t.bank.difficulty}: {t.bank.all}
          </option>
          {DIFFICULTIES.map((x) => (
            <option key={x} value={x}>
              {t.bank.difficulties[x]}
            </option>
          ))}
        </select>
        <select
          name="status"
          defaultValue={query.status ?? ""}
          aria-label={t.bank.status}
          className={inputClass}
        >
          <option value="">
            {t.bank.status}: {t.bank.all}
          </option>
          {STATUSES.map((x) => (
            <option key={x} value={x}>
              {t.bank.statuses[x]}
            </option>
          ))}
        </select>
        <button type="submit" className={buttonClass("secondary")}>
          {t.bank.filter}
        </button>
      </form>
      {questions.length === 0 ? (
        <Card>
          <EmptyState text={t.bank.empty} />
        </Card>
      ) : (
        <QuestionPicker questions={questions} />
      )}
    </>
  );
}
