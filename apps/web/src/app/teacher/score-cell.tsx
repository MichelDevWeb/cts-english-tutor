import { formatScore, type AttemptSummary } from "@cts/shared";
import { Badge } from "@/components/ui";
import { t } from "@/lib/i18n";

/** 10-point score, with how many answers still wait for the teacher. */
export function ScoreCell({ attempt }: { attempt: AttemptSummary | null }) {
  if (attempt?.scoreTen === null || attempt?.scoreTen === undefined) {
    return <span className="text-muted">{t.results.noScore}</span>;
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span className="font-extrabold">{formatScore(attempt.scoreTen)}</span>
      {attempt.pending > 0 && (
        <Badge tone="accent">
          {attempt.pending} {t.results.pending}
        </Badge>
      )}
    </span>
  );
}
