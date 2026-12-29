import {
  addMonths,
  formatDay,
  formatMonth,
  formatVnd,
  isoWeekday,
  timeRange,
  tuitionBalance,
  vietnamToday,
  type PaymentStatus,
} from "@cts/shared";
import Link from "next/link";
import { DataTable } from "@/components/data-table";
import { PageHeader } from "@/components/page-header";
import { PeriodNav } from "@/components/period-nav";
import { Badge, buttonClass, Card, EmptyState, type Tone } from "@/components/ui";
import { t } from "@/lib/i18n";
import { serverApi } from "@/lib/session";
import { monthFromParam } from "@/lib/week";
import { PaymentButton } from "./payment-button";

const WEEKDAYS = t.schedule.weekdays.split("|");
const STATUS: Record<PaymentStatus, { tone: Tone; label: string } | null> = {
  none: null,
  paid: { tone: "primary", label: t.tuition.statusPaid },
  partial: { tone: "accent", label: t.tuition.statusPartial },
  unpaid: { tone: "danger", label: t.tuition.statusUnpaid },
};

/** Học phí: what each student owes and paid for a month, and the lessons behind one total. */
export default async function TuitionPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const month = monthFromParam(params.month);
  const today = vietnamToday();
  const { students, sessions } = await (await serverApi()).tuition(month);
  const all = students.map((s) => ({ ...s, ...tuitionBalance(s) }));
  const owing = all.filter((s) => s.due > 0);
  const onlyOwing = params.owing === "1";
  const rows = onlyOwing ? owing : all;
  const selected = all.find((s) => s.studentId === params.student);
  const received = all.reduce((n, s) => n + s.paid, 0);
  const toCollect = owing.reduce((n, s) => n + s.due, 0);
  const href = (m: string, over: { owing?: boolean; student?: string } = {}) => {
    const query = new URLSearchParams({ month: m });
    if (over.owing ?? onlyOwing) query.set("owing", "1");
    const student = over.student ?? selected?.studentId;
    if (student) query.set("student", student);
    return `/teacher/tuition?${query}`;
  };
  const link = "font-bold text-primary-dark hover:underline";

  return (
    <>
      <PageHeader title={t.tuition.title} intro={t.tuition.intro} pose="wink" />
      <section className="space-y-4">
        <PeriodNav
          label={`${t.tuition.month} ${formatMonth(month)}`}
          previous={{ href: href(addMonths(month, -1)), label: t.tuition.previousMonth }}
          next={{ href: href(addMonths(month, 1)), label: t.tuition.nextMonth }}
        />
        {all.length === 0 ? (
          <Card>
            <EmptyState text={t.tuition.empty} />
          </Card>
        ) : (
          <>
            <div className="grid gap-3 sm:grid-cols-2">
              <Card>
                <p className="text-sm font-bold text-muted">{t.tuition.paidThisMonth}</p>
                <p className="text-2xl font-extrabold">{formatVnd(received)}</p>
              </Card>
              <Card>
                <p className="text-sm font-bold text-muted">{t.tuition.dueWithEarlier}</p>
                <p className={`text-2xl font-extrabold ${toCollect > 0 ? "text-danger" : ""}`}>
                  {formatVnd(toCollect)}
                </p>
              </Card>
            </div>
            <nav aria-label={t.tuition.filter} className="flex flex-wrap gap-2">
              {[
                { on: false, label: t.tuition.everyone, count: all.length },
                { on: true, label: t.tuition.owing, count: owing.length },
              ].map((f) => (
                <Link
                  key={f.label}
                  href={href(month, { owing: f.on })}
                  aria-current={f.on === onlyOwing ? "page" : undefined}
                  className={buttonClass(f.on === onlyOwing ? "primary" : "secondary")}
                >
                  {f.label} ({f.count})
                </Link>
              ))}
            </nav>
            {rows.length === 0 ? (
              <Card>
                <EmptyState text={t.tuition.allPaid} pose="wink" />
              </Card>
            ) : (
              <DataTable
                head={[
                  t.roles.student,
                  t.tuition.sessions,
                  t.tuition.total,
                  t.tuition.paid,
                  t.tuition.carried,
                  t.tuition.due,
                  "",
                ]}
              >
                {rows.map((s) => {
                  const status = STATUS[s.status];
                  return (
                    <tr key={s.studentId} className="align-top">
                      <td className="max-w-44 space-y-1 font-bold wrap-break-word">
                        <span className="block">{s.studentName}</span>
                        {status && <Badge tone={status.tone}>{status.label}</Badge>}
                      </td>
                      <td>
                        {s.sessions}
                        {s.cancelled > 0 && (
                          <span className="block text-xs text-muted">
                            {t.tuition.cancelledCount.replace("{n}", String(s.cancelled))}
                          </span>
                        )}
                      </td>
                      <td>
                        {formatVnd(s.total)}
                        {s.taughtTotal !== s.total && (
                          <span className="block text-xs text-muted">
                            {t.tuition.taught}:<br />
                            {formatVnd(s.taughtTotal)}
                          </span>
                        )}
                      </td>
                      <td>
                        {formatVnd(s.paid)}
                        {s.payment && (
                          <span className="block max-w-40 text-xs wrap-break-word text-muted">
                            {formatDay(s.payment.paidOn)}
                            {s.payment.note && `, ${s.payment.note}`}
                          </span>
                        )}
                      </td>
                      <td>
                        {s.earlier.length === 0
                          ? formatVnd(0)
                          : s.earlier.map((e) => (
                              <Link
                                key={e.month}
                                href={href(e.month, { owing: false, student: s.studentId })}
                                className={`block ${link}`}
                              >
                                {formatMonth(e.month)}:{" "}
                                {e.remaining < 0 && `${t.tuition.overpaid.toLowerCase()} `}
                                {formatVnd(Math.abs(e.remaining))}
                              </Link>
                            ))}
                      </td>
                      <td className="font-extrabold">
                        {formatVnd(Math.max(0, s.due))}
                        {s.due < 0 && (
                          <span className="block text-xs font-bold text-muted">
                            {t.tuition.overpaid}: {formatVnd(-s.due)}
                          </span>
                        )}
                      </td>
                      <td>
                        <div className="flex items-center gap-4">
                          {(s.total > 0 || s.payment) && (
                            <PaymentButton student={s} month={month} today={today} />
                          )}
                          <div>
                            <Link
                              href={`/print/tuition?month=${month}&student=${s.studentId}`}
                              className={`block py-1 ${link}`}
                            >
                              {t.tuition.notice}
                            </Link>
                            <Link
                              href={href(month, { student: s.studentId })}
                              className={`block py-1 ${link}`}
                            >
                              {t.tuition.viewSessions}
                            </Link>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </DataTable>
            )}
          </>
        )}
      </section>
      {selected && (
        <section className="space-y-3">
          <h2 className="text-xl font-extrabold">
            {t.tuition.detail} {selected.studentName}
          </h2>
          <DataTable head={[t.schedule.date, t.schedule.time, t.schedule.plan, t.tuition.fee]}>
            {sessions
              .filter((s) => s.studentId === selected.studentId)
              .map((s) => (
                <tr key={s.id ?? `${s.slotId}:${s.slotDate}`}>
                  <td className="font-bold">
                    <Link
                      href={`/teacher/schedule?week=${s.date}&student=${s.studentId}`}
                      className="hover:underline"
                    >
                      {WEEKDAYS[isoWeekday(s.date) - 1]}, {formatDay(s.date)}
                    </Link>
                  </td>
                  <td>{timeRange(s)}</td>
                  <td className="max-w-sm whitespace-pre-line wrap-break-word">{s.plan}</td>
                  <td>{s.cancelled ? <Badge>{t.schedule.cancelled}</Badge> : formatVnd(s.fee)}</td>
                </tr>
              ))}
          </DataTable>
        </section>
      )}
    </>
  );
}
