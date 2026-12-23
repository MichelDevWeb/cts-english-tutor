"use client";

import { ApiError, type DocumentPageView, type ExtractionView } from "@cts/shared";
import { useCallback, useEffect, useState } from "react";
import { Badge, buttonClass, Card, ProgressBar } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";

const ACTIVE = new Set(["queued", "running", "waiting_budget"]);
const POLL_MS = 3000;

const fill = (text: string, values: Record<string, number>) =>
  text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));

export function ExtractionPanel({
  documentId,
  initial,
}: {
  documentId: string;
  initial: ExtractionView;
}) {
  const [view, setView] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const running = view.job !== null && ACTIVE.has(view.job.status);

  const refresh = useCallback(async () => {
    setView(await browserApi.getExtraction(documentId));
  }, [documentId]);

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => void refresh().catch(() => {}), POLL_MS);
    return () => clearInterval(timer);
  }, [running, refresh]);

  async function start() {
    setBusy(true);
    setMessage(null);
    try {
      await browserApi.startExtraction(documentId);
      await refresh();
    } catch (err) {
      const code = err instanceof ApiError ? err.code : null;
      setMessage(
        code === "already_running"
          ? t.extraction.alreadyRunning
          : code === "already_extracted"
            ? t.extraction.alreadyExtracted
            : t.extraction.failed,
      );
      await refresh().catch(() => {});
    } finally {
      setBusy(false);
    }
  }

  const total = view.pageCount;
  const canStart = !running && (total === null || view.pagesDone < total);
  const status = running
    ? view.job!.status === "waiting_budget"
      ? t.extraction.waitingBudget
      : total
        ? fill(t.extraction.progress, { done: view.pagesDone, total })
        : t.extraction.progressUnknown
    : view.job === null
      ? t.extraction.notStarted
      : view.pagesDone > 0 && view.pagesFailed === 0
        ? t.extraction.done
        : null;

  return (
    <section className="space-y-4" aria-labelledby="extraction-title">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="extraction-title" className="text-xl font-extrabold">
            {t.extraction.title}
          </h2>
          <p className="text-muted">{t.extraction.intro}</p>
        </div>
        {canStart && (
          <button type="button" className={buttonClass()} disabled={busy} onClick={start}>
            {busy
              ? t.extraction.starting
              : view.pagesFailed > 0
                ? t.extraction.retry
                : t.extraction.start}
          </button>
        )}
      </div>

      <Card className="space-y-3">
        <p aria-live="polite" className="font-bold">
          {status}
          {view.pagesFailed > 0 && (
            <span className="ml-2">
              <Badge tone="danger">{fill(t.extraction.failedPages, { n: view.pagesFailed })}</Badge>
            </span>
          )}
        </p>
        {running && <ProgressBar value={view.job!.progress} label={t.extraction.title} />}
        {view.job?.status === "failed" && view.job.error && (
          <p className="text-danger">
            {t.jobs.error}: {t.extraction.errors[view.job.error] ?? view.job.error}
          </p>
        )}
        {message && <p role="alert">{message}</p>}
      </Card>

      {view.pages.length > 0 && (
        <ol className="space-y-3">
          {view.pages.map((p) => (
            <PageRow key={p.pageNo} page={p} />
          ))}
        </ol>
      )}
    </section>
  );
}

function PageRow({ page }: { page: DocumentPageView }) {
  return (
    <li>
      <Card className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-extrabold">
            {t.extraction.page} {page.pageNo}
          </span>
          {page.printedPageNo && (
            <span className="text-muted">
              ({t.extraction.printedPage} {page.printedPageNo})
            </span>
          )}
          {page.status === "done" ? (
            <>
              <Badge tone={page.canSkipReview ? "primary" : "accent"}>
                {t.extraction.confidence} {Math.round((page.confidence ?? 0) * 100)}%
              </Badge>
              {page.canSkipReview && <Badge>{t.extraction.canSkip}</Badge>}
            </>
          ) : (
            <Badge tone="danger">
              {t.extraction.pageError}:{" "}
              {(page.error && t.extraction.errors[page.error]) ?? page.error}
            </Badge>
          )}
        </div>
        {page.uncertain.length > 0 && (
          <p className="text-sm">
            <span className="font-bold">{t.extraction.uncertain}: </span>
            {page.uncertain.map((u, i) => (
              <span key={i} className="mr-2">
                <mark className="rounded bg-yellow-200 px-1">{u.text}</mark> ({u.reason})
              </span>
            ))}
          </p>
        )}
        {page.markdown !== null && (
          <details>
            <summary className="cursor-pointer text-primary-dark">{t.extraction.showText}</summary>
            <pre className="mt-2 max-h-96 overflow-auto rounded-lg bg-slate-50 p-3 text-sm whitespace-pre-wrap">
              {page.markdown}
            </pre>
          </details>
        )}
      </Card>
    </li>
  );
}
