"use client";

import { minuteToTime, timeToMinute, type StudentSummary } from "@cts/shared";
import { useState } from "react";
import { buttonClass, Field, inputClass } from "@/components/ui";
import { t } from "@/lib/i18n";

export const wideInput = `${inputClass} w-full`;

export function StudentField({
  students,
  value,
  onChange,
}: {
  students: StudentSummary[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <Field label={t.schedule.student}>
      <select
        required
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={wideInput}
      >
        <option value="" disabled />
        {students.map((s) => (
          <option key={s.id} value={s.id}>
            {s.name}
          </option>
        ))}
      </select>
    </Field>
  );
}

/** Start time, length and fee; read them back with `readTimeFields`. */
export function TimeFields({
  startMinute,
  durationMinutes,
  fee,
}: {
  startMinute?: number;
  durationMinutes?: number;
  fee?: number;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.schedule.time}>
          <input
            type="time"
            name="time"
            required
            defaultValue={startMinute === undefined ? "" : minuteToTime(startMinute)}
            className={wideInput}
          />
        </Field>
        <Field label={t.schedule.duration}>
          <input
            type="number"
            name="duration"
            required
            min={15}
            max={480}
            step={5}
            defaultValue={durationMinutes ?? 90}
            className={wideInput}
          />
        </Field>
      </div>
      <Field label={t.schedule.fee}>
        <input
          type="number"
          name="fee"
          required
          min={0}
          max={100_000_000}
          step={1000}
          inputMode="numeric"
          defaultValue={fee ?? ""}
          className={wideInput}
        />
      </Field>
    </>
  );
}

export function readTimeFields(data: FormData) {
  return {
    startMinute: timeToMinute(String(data.get("time"))),
    durationMinutes: Number(data.get("duration")),
    fee: Number(data.get("fee")),
  };
}

/** Asks for a second click before a delete. */
export function ConfirmButton({
  label,
  confirmLabel,
  disabled,
  onConfirm,
}: {
  label: string;
  confirmLabel: string;
  disabled: boolean;
  onConfirm: () => void;
}) {
  const [asked, setAsked] = useState(false);
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => (asked ? onConfirm() : setAsked(true))}
      onBlur={() => setAsked(false)}
      className={`${buttonClass("secondary")} text-danger!`}
    >
      {asked ? confirmLabel : label}
    </button>
  );
}

export function SaveButton({ busy }: { busy: boolean }) {
  return (
    <button type="submit" disabled={busy} className={buttonClass()}>
      {busy ? t.schedule.saving : t.schedule.save}
    </button>
  );
}

export function SaveError() {
  return (
    <p role="alert" className="text-sm font-bold text-danger">
      {t.schedule.failed}
    </p>
  );
}
