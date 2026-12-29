"use client";

import { X } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { t } from "@/lib/i18n";

/** Modal on the native <dialog>: focus trap and Escape come from the browser. Mount it to open. */
export function Dialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto max-h-[92dvh] w-[calc(100%-1.5rem)] max-w-lg overflow-y-auto rounded-card bg-white p-5 text-ink backdrop:bg-ink/50"
    >
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-extrabold">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.schedule.close}
          className="grid size-12 shrink-0 place-items-center rounded-full hover:bg-canvas"
        >
          <X size={22} />
        </button>
      </div>
      {children}
    </dialog>
  );
}
