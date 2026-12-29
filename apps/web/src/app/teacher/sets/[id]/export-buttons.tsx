"use client";

import type { Question } from "@cts/shared";
import { FileDown, Printer } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { buttonClass } from "@/components/ui";
import { fileName } from "@/lib/export/common";
import { t } from "@/lib/i18n";

/**
 * Word file built in the browser (no Worker CPU spent), and a print page for PDF.
 * The docx library loads only when the button is pressed.
 */
export function ExportButtons({
  setId,
  title,
  questions,
}: {
  setId: string;
  title: string;
  questions: Question[];
}) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const download = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const { worksheetDocx } = await import("@/lib/export/worksheet");
      const blob = await worksheetDocx({ title, instructionsVi: null, questions });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName(title, "docx");
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        className={buttonClass()}
        disabled={busy}
        onClick={() => void download()}
      >
        <FileDown size={18} /> {busy ? t.export.preparing : t.export.word}
      </button>
      <Link href={`/print/sets/${setId}`} className={buttonClass("secondary")}>
        <Printer size={18} /> {t.export.print}
      </Link>
      {failed && (
        <span role="alert" className="text-sm font-bold text-danger">
          {t.export.failed}
        </span>
      )}
    </div>
  );
}
