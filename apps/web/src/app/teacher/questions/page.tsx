import { DIFFICULTIES, listQuestionsQuerySchema, QUESTION_TYPES, SKILLS } from "@cts/shared";
import { PageHeader } from "@/components/page-header";
import { buttonClass, Card, EmptyState, Field, inputClass } from "@/components/ui";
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
    skill: param(raw.skill),
    type: param(raw.type),
    difficulty: param(raw.difficulty),
    status: param(raw.status),
  });
  const query = parsed.success ? parsed.data : {};
  const { questions } = await (await serverApi()).listQuestions(query);

  return (
    <>
      <PageHeader title={t.bank.title} intro={t.bank.intro} />
      <form
        method="get"
        className="grid grid-cols-2 items-end gap-3 sm:grid-cols-3 xl:grid-cols-[repeat(5,1fr)_auto]"
      >
        <Field label={t.documents.grade}>
          <select
            name="gradeLevel"
            defaultValue={query.gradeLevel ?? ""}
            className={`${inputClass} w-full`}
          >
            <option value="">{t.bank.all}</option>
            {GRADES.map((x) => (
              <option key={x} value={x}>
                {t.documents.grade} {x}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.bank.skill}>
          <select name="skill" defaultValue={query.skill ?? ""} className={`${inputClass} w-full`}>
            <option value="">{t.bank.all}</option>
            {SKILLS.map((x) => (
              <option key={x} value={x}>
                {t.skills[x]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.bank.type}>
          <select name="type" defaultValue={query.type ?? ""} className={`${inputClass} w-full`}>
            <option value="">{t.bank.all}</option>
            {QUESTION_TYPES.map((x) => (
              <option key={x} value={x}>
                {t.bank.types[x]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.bank.difficulty}>
          <select
            name="difficulty"
            defaultValue={query.difficulty ?? ""}
            className={`${inputClass} w-full`}
          >
            <option value="">{t.bank.all}</option>
            {DIFFICULTIES.map((x) => (
              <option key={x} value={x}>
                {t.bank.difficulties[x]}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.bank.status}>
          <select
            name="status"
            defaultValue={query.status ?? ""}
            className={`${inputClass} w-full`}
          >
            <option value="">{t.bank.all}</option>
            {STATUSES.map((x) => (
              <option key={x} value={x}>
                {t.bank.statuses[x]}
              </option>
            ))}
          </select>
        </Field>
        <button type="submit" className={buttonClass("secondary")}>
          {t.bank.filter}
        </button>
      </form>
      {questions.length === 0 ? (
        <Card>
          <EmptyState text={Object.values(query).some(Boolean) ? t.bank.noneMatch : t.bank.empty} />
        </Card>
      ) : (
        <QuestionPicker questions={questions} />
      )}
    </>
  );
}
