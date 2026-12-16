import {
  DOCUMENT_STATUSES,
  listDocumentsQuerySchema,
  type DocumentStatus,
  type DocumentView,
} from "@cts/shared";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { Badge, buttonClass, Card, EmptyState, inputClass, type Tone } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { UploadForm } from "./upload-form";

const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

const TONE: Record<DocumentStatus, Tone> = {
  uploaded: "neutral",
  extracting: "accent",
  review: "accent",
  ready: "primary",
  failed: "danger",
};

function formatSize(bytes: number | null): string {
  if (bytes === null) return "";
  return bytes >= 1_000_000
    ? `${(bytes / 1_000_000).toFixed(1)} MB`
    : `${Math.ceil(bytes / 1000)} KB`;
}

function pagesLabel(d: DocumentView): string {
  if (d.pageCount !== null) return `${d.pageCount} ${t.documents.pages}`;
  return `${d.fileCount} ${t.documents.files_}`;
}

export default async function DocumentsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const raw = await searchParams;
  const parsed = listDocumentsQuerySchema.safeParse({
    q: typeof raw.q === "string" && raw.q ? raw.q : undefined,
    gradeLevel: typeof raw.gradeLevel === "string" && raw.gradeLevel ? raw.gradeLevel : undefined,
    status: typeof raw.status === "string" && raw.status ? raw.status : undefined,
  });
  const query = parsed.success ? parsed.data : {};
  const { documents } = await (await serverApi()).listDocuments(query);

  return (
    <>
      <PageHeader title={t.documents.title} intro={t.documents.intro} pose="read" />

      <section className="space-y-3">
        <h2 className="text-xl font-extrabold">{t.documents.uploadTitle}</h2>
        <UploadForm defaultGrade={query.gradeLevel ?? 6} />
      </section>

      <section className="space-y-4">
        <form method="get" className="flex flex-wrap items-center gap-3">
          <input
            name="q"
            defaultValue={query.q ?? ""}
            placeholder={t.documents.search}
            aria-label={t.documents.search}
            className={`${inputClass} w-full sm:w-64`}
          />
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
            name="status"
            defaultValue={query.status ?? ""}
            aria-label={t.jobs.status}
            className={inputClass}
          >
            <option value="">{t.documents.allStatuses}</option>
            {DOCUMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t.documents.status[s]}
              </option>
            ))}
          </select>
          <button type="submit" className={buttonClass("secondary")}>
            {t.documents.filter}
          </button>
        </form>

        {documents.length === 0 ? (
          <Card>
            <EmptyState text={t.documents.empty} />
          </Card>
        ) : (
          <DataTable
            head={[
              t.documents.docTitle,
              t.documents.grade,
              t.documents.unit,
              t.documents.size,
              t.jobs.status,
              t.documents.uploadedAt,
            ]}
          >
            {documents.map((d) => (
              <tr key={d.id}>
                <td className="max-w-xs whitespace-normal">
                  <a
                    href={`/api/documents/${d.id}/files/0`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-bold wrap-break-word text-primary-dark hover:underline"
                  >
                    {d.title}
                  </a>
                </td>
                <td>{d.gradeLevel ?? ""}</td>
                <td>{d.unitNumber !== null ? `Unit ${d.unitNumber}: ${d.unitTitle}` : ""}</td>
                <td className="text-muted">
                  {pagesLabel(d)} · {formatSize(d.sizeBytes)}
                </td>
                <td>
                  <Badge tone={TONE[d.status]}>{t.documents.status[d.status]}</Badge>
                </td>
                <td className="text-muted">
                  {new Date(d.createdAt).toLocaleDateString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}
                </td>
              </tr>
            ))}
          </DataTable>
        )}
      </section>
    </>
  );
}
