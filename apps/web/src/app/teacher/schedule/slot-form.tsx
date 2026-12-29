"use client";

import type { SlotView } from "@cts/shared";
import { useState } from "react";
import { Dialog } from "@/components/dialog";
import { Field } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";
import {
  ConfirmButton,
  readTimeFields,
  SaveButton,
  SaveError,
  TimeFields,
  wideInput,
} from "./form-parts";
import { useSave } from "./use-save";

/** Changes or stops a weekly lesson from a chosen day on. */
export function SlotForm({
  slot,
  today,
  onClose,
  onSaved,
}: {
  slot: SlotView;
  today: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { state, save } = useSave(onSaved);
  const [from, setFrom] = useState(today > slot.startsOn ? today : slot.startsOn);
  const busy = state === "busy";
  return (
    <Dialog title={`${t.schedule.editSlot}: ${slot.studentName}`} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          void save(() =>
            browserApi.updateSlot(slot.id, {
              weekday: Number(data.get("weekday")),
              ...readTimeFields(data),
              from,
            }),
          );
        }}
        className="space-y-4"
      >
        <Field label={t.schedule.weekday}>
          <select name="weekday" defaultValue={slot.weekday} className={wideInput}>
            {t.schedule.weekdays.split("|").map((name, i) => (
              <option key={name} value={i + 1}>
                {name}
              </option>
            ))}
          </select>
        </Field>
        <TimeFields {...slot} />
        <Field label={t.schedule.applyFrom}>
          <input
            type="date"
            required
            min={slot.startsOn}
            max={slot.endsOn ?? undefined}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className={wideInput}
          />
          <span className="block text-sm text-muted">{t.schedule.applyFromHint}</span>
        </Field>
        {state === "error" && <SaveError />}
        <div className="flex flex-wrap gap-3">
          <SaveButton busy={busy} />
          <ConfirmButton
            key={from}
            label={t.schedule.stop}
            confirmLabel={t.schedule.stopConfirm}
            disabled={busy || !from}
            onConfirm={() => void save(() => browserApi.stopSlot(slot.id, from))}
          />
        </div>
      </form>
    </Dialog>
  );
}
