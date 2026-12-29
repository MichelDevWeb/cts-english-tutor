"use client";

import { formatMonth, formatVnd, tuitionBalance, type TuitionStudent } from "@cts/shared";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dialog } from "@/components/dialog";
import { buttonClass, Field } from "@/components/ui";
import { browserApi } from "@/lib/api";
import { t } from "@/lib/i18n";
import { ConfirmButton, SaveButton, SaveError, wideInput } from "../schedule/form-parts";
import { useSave } from "../schedule/use-save";

interface Props {
  student: TuitionStudent;
  month: string;
  today: string;
}

/** Opens the form that records what a student's parents paid for the month. */
export function PaymentButton(props: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const { payment } = props.student;
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${payment ? t.tuition.editPayment : t.tuition.markPaid}: ${props.student.studentName}`}
        className={buttonClass(payment ? "secondary" : "primary")}
      >
        {payment ? t.tuition.edit : t.tuition.markPaid}
      </button>
      {open && (
        <PaymentForm
          {...props}
          onClose={() => setOpen(false)}
          onSaved={() => {
            setOpen(false);
            router.refresh();
          }}
        />
      )}
    </>
  );
}

function PaymentForm({
  student,
  month,
  today,
  onClose,
  onSaved,
}: Props & { onClose: () => void; onSaved: () => void }) {
  const { state, save } = useSave(onSaved);
  const { payment, studentId, total } = student;
  // Money paid in excess for earlier months counts towards this one.
  const full = Math.max(0, total + Math.min(0, tuitionBalance(student).carried));
  const [amount, setAmount] = useState(String(payment?.amount ?? (full || "")));
  const busy = state === "busy";
  return (
    <Dialog
      title={`${student.studentName}: ${t.tuition.month.toLowerCase()} ${formatMonth(month)}`}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          void save(() =>
            browserApi.savePayment(studentId, month, {
              amount: Number(amount),
              paidOn: String(data.get("paidOn")),
              note: String(data.get("note")),
            }),
          );
        }}
        className="space-y-4"
      >
        <Field label={t.tuition.amount}>
          <input
            type="number"
            required
            min={1}
            max={1_000_000_000}
            inputMode="numeric"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={wideInput}
          />
          <span className="block text-sm text-muted">
            {t.tuition.amountHint.replace("{total}", formatVnd(total))}
          </span>
        </Field>
        {full > 0 && Number(amount) !== full && (
          <button
            type="button"
            onClick={() => setAmount(String(full))}
            className={buttonClass("secondary")}
          >
            {t.tuition.fillFull.replace("{amount}", formatVnd(full))}
          </button>
        )}
        <Field label={t.tuition.paidOn}>
          <input
            type="date"
            name="paidOn"
            required
            defaultValue={payment?.paidOn ?? today}
            className={wideInput}
          />
        </Field>
        <Field label={t.tuition.note}>
          <input
            name="note"
            maxLength={500}
            defaultValue={payment?.note}
            placeholder={t.tuition.noteHint}
            className={wideInput}
          />
        </Field>
        {state === "error" && <SaveError />}
        <div className="flex flex-wrap gap-3">
          <SaveButton busy={busy} />
          {payment && (
            <ConfirmButton
              label={t.tuition.removePayment}
              confirmLabel={t.tuition.removePaymentConfirm}
              disabled={busy}
              onConfirm={() => void save(() => browserApi.deletePayment(studentId, month))}
            />
          )}
        </div>
      </form>
    </Dialog>
  );
}
