"use client";

import {
  formatDay,
  formatMonth,
  formatVnd,
  isoWeekday,
  timeRange,
  tuitionBalance,
  type SessionView,
  type TuitionStudent,
} from "@cts/shared";
import { Copy } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { PrintButton } from "@/components/print-button";
import { buttonClass, Field, inputClass } from "@/components/ui";
import { t } from "@/lib/i18n";
import { noticeLines, noticeMessage, noticeResult } from "@/lib/tuition-notice";

const WEEKDAYS = t.schedule.weekdays.split("|");
const noSubscription = () => () => {};

/** Text kept in this browser. The key holds the user's id: teachers may share a computer. */
function useSavedText(key: string): [string, (value: string) => void] {
  const saved = useSyncExternalStore(
    noSubscription,
    () => {
      try {
        return localStorage.getItem(key) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );
  const [edited, setEdited] = useState<string | null>(null);
  return [
    edited ?? saved,
    (value) => {
      setEdited(value);
      try {
        localStorage.setItem(key, value);
      } catch {
        // Storage is off: the text still goes on this notice.
      }
    },
  ];
}

export function Notice({
  student,
  sessions,
  month,
  today,
  userId,
  teacherName,
}: {
  student: TuitionStudent;
  sessions: SessionView[];
  month: string;
  today: string;
  userId: string;
  teacherName: string | null;
}) {
  const [info, setInfo] = useSavedText(`cts-payment-info:${userId}`);
  const [copy, setCopy] = useState<"idle" | "copied" | "failed">("idle");
  const message = noticeMessage(student, sessions, month, info);
  const { due } = tuitionBalance(student);
  return (
    <>
      <style>{`
        @page { size: A4; margin: 2cm; }
        .sheet { font-family: "Times New Roman", Times, serif; font-size: 13pt; line-height: 1.4; color: #000; }
        .sheet table { width: 100%; border-collapse: collapse; font-size: 12pt; }
        .sheet th, .sheet td { border: 1px solid #000; padding: 0.2em 0.5em; text-align: left; vertical-align: top; }
        .sheet tr { break-inside: avoid; }
        .sheet .num { text-align: right; white-space: nowrap; }
        @media print { .no-print { display: none !important; } body { background: #fff; } }
      `}</style>
      <div className="no-print space-y-4 border-b border-line bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <PrintButton />
          <Link
            href={`/teacher/tuition?month=${month}`}
            className="font-bold text-primary-dark underline"
          >
            {t.export.back}
          </Link>
          <span className="text-sm text-muted">{t.export.printHint}</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label={t.tuition.paymentInfo}>
            <textarea
              rows={5}
              maxLength={1000}
              value={info}
              onChange={(e) => {
                setInfo(e.target.value);
                setCopy("idle");
              }}
              placeholder={t.tuition.paymentInfoHint}
              className={`${inputClass} w-full`}
            />
            <span className="block text-sm text-muted">{t.tuition.paymentInfoSaved}</span>
          </Field>
          <div className="space-y-2">
            <Field label={t.tuition.message}>
              <textarea
                readOnly
                rows={5}
                value={message}
                onFocus={(e) => e.target.select()}
                className={`${inputClass} w-full`}
              />
            </Field>
            <button
              type="button"
              className={buttonClass("secondary")}
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(message);
                  setCopy("copied");
                } catch {
                  setCopy("failed");
                }
              }}
            >
              <Copy size={18} /> {copy === "copied" ? t.tuition.copied : t.tuition.copyMessage}
            </button>
            {copy === "failed" && (
              <p role="alert" className="text-sm font-bold text-danger">
                {t.tuition.copyFailed}
              </p>
            )}
          </div>
        </div>
      </div>
      <main className="sheet mx-auto max-w-[17cm] space-y-3 bg-white p-4 sm:p-6 print:max-w-none print:p-0">
        <h1 className="text-center text-[15pt] font-bold uppercase">
          {t.tuition.noticeTitle} {t.tuition.month} {formatMonth(month)}
        </h1>
        <div>
          <p>
            {t.tuition.noticeStudent}: <b>{student.studentName}</b>
          </p>
          {teacherName && (
            <p>
              {t.tuition.noticeTeacher}: {teacherName}
            </p>
          )}
          <p>
            {t.tuition.noticeSessions}: {student.sessions}
          </p>
        </div>
        {sessions.length === 0 ? (
          <p>{t.tuition.noticeNoSessions}</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th scope="col">{t.schedule.date}</th>
                <th scope="col">{t.tuition.noticeTime}</th>
                <th scope="col">{t.schedule.plan}</th>
                <th scope="col" className="num">
                  {t.tuition.fee}
                </th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id ?? `${s.slotId}:${s.slotDate}`}>
                  <td>
                    {WEEKDAYS[isoWeekday(s.date) - 1]}, {formatDay(s.date).slice(0, 5)}
                  </td>
                  <td>{timeRange(s)}</td>
                  <td className="whitespace-pre-line wrap-break-word">
                    {s.cancelled ? t.tuition.noticeSessionOff : s.plan}
                  </td>
                  <td className="num">{formatVnd(s.cancelled ? 0 : s.fee)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div>
          {noticeLines(student, month).map((l) => (
            <p key={l.label} className="flex justify-between gap-4">
              <span>{l.label}</span>
              <span className="whitespace-nowrap">{l.value}</span>
            </p>
          ))}
          <p className="mt-1 border-t border-black pt-1 text-right text-[14pt] font-bold">
            {noticeResult(student)}
          </p>
        </div>
        {due > 0 && info.trim() && (
          <p className="whitespace-pre-line wrap-break-word">{info.trim()}</p>
        )}
        <p className="text-right italic">{formatDay(today)}</p>
      </main>
    </>
  );
}
