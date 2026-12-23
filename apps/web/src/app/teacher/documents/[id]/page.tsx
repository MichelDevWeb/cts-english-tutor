import { ApiError } from "@cts/shared";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { buttonClass } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { ExtractionPanel } from "./extraction-panel";

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const api = await serverApi();
  const [{ document }, extraction] = await Promise.all([
    api.getDocument(id),
    api.getExtraction(id),
  ]).catch((err: unknown) => {
    if (err instanceof ApiError && err.status === 404) notFound();
    throw err;
  });
  const meta = [
    document.gradeLevel !== null ? `${t.documents.grade} ${document.gradeLevel}` : null,
    document.unitNumber !== null ? `Unit ${document.unitNumber}: ${document.unitTitle}` : null,
    document.pageCount !== null ? `${document.pageCount} ${t.documents.pages}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
  return (
    <>
      <PageHeader title={document.title} intro={meta} pose="read">
        <a
          href={`/api/documents/${document.id}/files/0`}
          target="_blank"
          rel="noreferrer"
          className={buttonClass("secondary")}
        >
          {t.documents.openFile}
        </a>
      </PageHeader>
      <ExtractionPanel documentId={document.id} initial={extraction} />
    </>
  );
}
