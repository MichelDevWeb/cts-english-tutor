import { DOCUMENT_STATUSES, listDocumentsQuerySchema, type DocumentView } from "@cts/shared";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { UploadForm } from "./upload-form";

const GRADES = Array.from({ length: 12 }, (_, i) => i + 1);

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
    <div className="max-w-5xl">
      <h1 className="text-2xl font-semibold">{t.documents.title}</h1>

      <h2 className="mt-6 text-lg font-semibold">{t.documents.uploadTitle}</h2>
      <UploadForm defaultGrade={query.gradeLevel ?? 6} />

      <form method="get" className="mt-8 flex flex-wrap items-end gap-3">
        <input
          name="q"
          defaultValue={query.q ?? ""}
          placeholder={t.documents.search}
          aria-label={t.documents.search}
          className="w-64 rounded-md border border-slate-300 px-3 py-2"
        />
        <select
          name="gradeLevel"
          defaultValue={query.gradeLevel ?? ""}
          aria-label={t.documents.grade}
          className="rounded-md border border-slate-300 px-3 py-2"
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
          className="rounded-md border border-slate-300 px-3 py-2"
        >
          <option value="">{t.documents.allStatuses}</option>
          {DOCUMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t.documents.status[s]}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          {t.documents.filter}
        </button>
      </form>

      {documents.length === 0 ? (
        <p className="mt-4 text-slate-500">{t.documents.empty}</p>
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-slate-500">
            <tr>
              <th className="py-2">{t.documents.docTitle}</th>
              <th className="py-2">{t.documents.grade}</th>
              <th className="py-2">{t.documents.unit}</th>
              <th className="py-2" />
              <th className="py-2">{t.jobs.status}</th>
              <th className="py-2">{t.documents.uploadedAt}</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((d) => (
              <tr key={d.id} className="border-b border-slate-100">
                <td className="py-2">
                  <a
                    href={`/api/documents/${d.id}/files/0`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium text-teal-800 hover:underline"
                  >
                    {d.title}
                  </a>
                </td>
                <td className="py-2">{d.gradeLevel ?? ""}</td>
                <td className="py-2">
                  {d.unitNumber !== null ? `Unit ${d.unitNumber}: ${d.unitTitle}` : ""}
                </td>
                <td className="py-2 text-slate-500">
                  {pagesLabel(d)} · {formatSize(d.sizeBytes)}
                </td>
                <td className="py-2">
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">
                    {t.documents.status[d.status]}
                  </span>
                </td>
                <td className="py-2 text-slate-500">
                  {new Date(d.createdAt).toLocaleDateString("vi-VN", {
                    timeZone: "Asia/Ho_Chi_Minh",
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
