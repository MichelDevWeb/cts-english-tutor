"use client";

import { Printer } from "lucide-react";
import { buttonClass } from "@/components/ui";
import { t } from "@/lib/i18n";

export function PrintButton() {
  return (
    <button type="button" className={buttonClass()} onClick={() => window.print()}>
      <Printer size={18} /> {t.export.printNow}
    </button>
  );
}
