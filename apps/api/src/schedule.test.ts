import type { MyScheduleView, TeacherScheduleView, TuitionView } from "@cts/shared";
import { expect, it } from "vitest";
import { setupQuestionBank } from "./test/question-bank";

// 2027-01-05 is a Tuesday.
const SLOT = {
  weekday: 2,
  startMinute: 18 * 60,
  durationMinutes: 90,
  fee: 200_000,
  startsOn: "2027-01-01",
};
const LESSON = {
  date: "2027-01-05",
  startMinute: 18 * 60,
  durationMinutes: 90,
  fee: 200_000,
  plan: "",
  cancelled: false,
};

async function setup() {
  const s = await setupQuestionBank();
  const cookie = s.teacherA.cookie;
  const an = await s.student(cookie, "an.6a");
  const send = async <T = { id: string }>(
    method: string,
    path: string,
    body?: unknown,
    status = 200,
  ) => {
    const res = await s.call(method, path, { cookie, body });
    expect(res.status, `${method} ${path}`).toBe(status);
    return (await res.json()) as T;
  };
  const slot = await send("POST", "/teacher/slots", { ...SLOT, studentId: an.id }, 201);
  const month = (m: string) => send<TuitionView>("GET", `/teacher/tuition?month=${m}`);
  const lessons = async (m: string) =>
    (await month(m)).sessions.map((x) => [x.date, x.startMinute, x.fee, x.plan]);
  return { ...s, cookie, an, send, slot, month, lessons };
}

it("repeats a weekly lesson and sums the month without cancelled lessons", async () => {
  const s = await setup();
  await s.send("PUT", `/teacher/slots/${s.slot.id}/sessions/2027-01-12`, {
    ...LESSON,
    date: "2027-01-12",
    cancelled: true,
  });
  await s.send(
    "POST",
    "/teacher/sessions",
    { ...LESSON, date: "2027-01-30", fee: 300_000, studentId: s.an.id },
    201,
  );
  const jan = await s.month("2027-01");
  expect(jan.sessions.map((x) => x.date)).toEqual([
    "2027-01-05",
    "2027-01-12",
    "2027-01-19",
    "2027-01-26",
    "2027-01-30",
  ]);
  expect(jan.students).toEqual([
    expect.objectContaining({ studentId: s.an.id, sessions: 4, cancelled: 1, total: 900_000 }),
  ]);
});

it("saves one lesson twice without duplicating it, and moves it to another month", async () => {
  const s = await setup();
  const path = `/teacher/slots/${s.slot.id}/sessions/2027-01-26`;
  const first = await s.send("PUT", path, { ...LESSON, date: "2027-01-26", plan: "Unit 7" });
  const again = await s.send("PUT", path, { ...LESSON, date: "2027-02-01", plan: "Unit 7" });
  expect(again.id).toBe(first.id);
  expect((await s.lessons("2027-01")).map((l) => l[0])).toEqual([
    "2027-01-05",
    "2027-01-12",
    "2027-01-19",
  ]);
  expect((await s.lessons("2027-02"))[0]).toEqual(["2027-02-01", 1080, 200_000, "Unit 7"]);
  // Not a day of this slot.
  await s.send("PUT", `/teacher/slots/${s.slot.id}/sessions/2027-01-27`, LESSON, 404);
  // Deleting it would bring the weekly lesson back, so it can only be cancelled.
  await s.send("DELETE", `/teacher/sessions/${first.id}`, undefined, 409);
});

it("changes a weekly lesson from a day on and keeps the past and the plans", async () => {
  const s = await setup();
  const put = (day: string, over: object) =>
    s.send("PUT", `/teacher/slots/${s.slot.id}/sessions/${day}`, { ...LESSON, date: day, ...over });
  await put("2027-01-05", { plan: "old" });
  await put("2027-01-19", { plan: "keeps plan" });
  await put("2027-01-26", { plan: "own fee", fee: 500_000 });
  const { id } = await s.send("PATCH", `/teacher/slots/${s.slot.id}`, {
    weekday: 4,
    startMinute: 19 * 60,
    durationMinutes: 90,
    fee: 250_000,
    from: "2027-01-18",
  });
  expect(id).not.toBe(s.slot.id);
  expect(await s.lessons("2027-01")).toEqual([
    ["2027-01-05", 1080, 200_000, "old"],
    ["2027-01-12", 1080, 200_000, ""],
    ["2027-01-21", 1140, 250_000, "keeps plan"],
    ["2027-01-28", 1140, 500_000, "own fee"],
  ]);
  // From its first day on, the slot is changed in place.
  const same = await s.send("PATCH", `/teacher/slots/${id}`, {
    weekday: 3,
    startMinute: 19 * 60,
    durationMinutes: 90,
    fee: 260_000,
    from: "2027-01-01",
  });
  expect(same.id).toBe(id);
  expect((await s.lessons("2027-01")).slice(2)).toEqual([
    ["2027-01-20", 1140, 260_000, "keeps plan"],
    ["2027-01-27", 1140, 500_000, "own fee"],
  ]);
  const old = { weekday: 4, startMinute: 0, durationMinutes: 60, fee: 0, from: "2027-02-01" };
  await s.send("PATCH", `/teacher/slots/${s.slot.id}`, old, 409);
});

it("stops a weekly lesson and keeps earlier lessons, also one taught ahead of time", async () => {
  const s = await setup();
  await s.send("PUT", `/teacher/slots/${s.slot.id}/sessions/2027-01-19`, {
    ...LESSON,
    date: "2027-01-14",
  });
  await s.send("PUT", `/teacher/slots/${s.slot.id}/sessions/2027-01-26`, {
    ...LESSON,
    date: "2027-01-26",
  });
  await s.send("DELETE", `/teacher/slots/${s.slot.id}?from=2027-01-15`);
  const kept = ["2027-01-05", "2027-01-12", "2027-01-14"];
  expect((await s.lessons("2027-01")).map((l) => l[0])).toEqual(kept);
  await s.send("DELETE", `/teacher/slots/${s.slot.id}?from=2027-01-01`);
  expect((await s.month("2027-01")).sessions).toEqual([]);
});

it("shows the student their lessons and exams without fees", async () => {
  const s = await setup();
  await s.send("PUT", `/teacher/slots/${s.slot.id}/sessions/2027-01-05`, {
    ...LESSON,
    plan: "Passive voice",
  });
  const exam = { title: "Cuối kỳ 1", date: "2027-01-08", focus: "Unit 1-6" };
  const { id } = await s.send("POST", "/teacher/exams", { ...exam, studentId: s.an.id }, 201);
  await s.send("PUT", `/teacher/exams/${id}`, { ...exam, date: "2027-01-09" });

  const week = "from=2027-01-04&to=2027-01-10";
  const res = await s.call("GET", `/me/schedule?${week}`, { cookie: s.an.cookie });
  const text = await res.text();
  expect(text).not.toContain("fee");
  expect(JSON.parse(text) as MyScheduleView).toEqual({
    sessions: [
      {
        date: "2027-01-05",
        startMinute: 1080,
        durationMinutes: 90,
        plan: "Passive voice",
        cancelled: false,
      },
    ],
    exams: [{ id, ...exam, date: "2027-01-09" }],
  });
  const mine = await s.send<TeacherScheduleView>("GET", `/teacher/schedule?${week}`);
  expect([mine.sessions.length, mine.slots.length, mine.exams.length]).toEqual([1, 1, 1]);
  await s.send("DELETE", `/teacher/exams/${id}`);
  expect((await s.send<TeacherScheduleView>("GET", `/teacher/schedule?${week}`)).exams).toEqual([]);
});

it("records, corrects and removes a month's payment", async () => {
  const s = await setup();
  const path = `/teacher/tuition/${s.an.id}/2027-01`;
  const pay = (amount: number) => ({ amount, paidOn: "2027-01-20", note: " Chuyển khoản " });
  const payment = async () => (await s.month("2027-01")).students[0]!.payment;
  expect(await payment()).toBeNull();
  const first = await s.send("PUT", path, pay(300_000));
  const again = await s.send("PUT", path, pay(800_000));
  expect(again.id).toBe(first.id);
  expect(await payment()).toEqual({ amount: 800_000, paidOn: "2027-01-20", note: "Chuyển khoản" });
  await s.send("DELETE", path);
  expect(await payment()).toBeNull();
  await s.send("DELETE", path, undefined, 404);
  await s.send("PUT", path, pay(0), 400);
  await s.send("PUT", `/teacher/tuition/${s.an.id}/2027-13`, pay(1), 400);
});

it("shows what earlier months still owe, also after the lessons stopped", async () => {
  const s = await setup();
  // Months in the past of any test run; both have one lesson.
  for (const date of ["2026-05-05", "2026-06-02"]) {
    await s.send("POST", "/teacher/sessions", { ...LESSON, date, studentId: s.an.id }, 201);
  }
  const pay = (month: string, amount: number) =>
    s.send("PUT", `/teacher/tuition/${s.an.id}/${month}`, {
      amount,
      paidOn: "2026-07-01",
      note: "",
    });
  await pay("2026-05", 200_000);
  await pay("2026-06", 50_000);
  const july = await s.month("2026-07");
  expect(july.sessions).toEqual([]);
  expect(july.students).toEqual([
    expect.objectContaining({
      studentId: s.an.id,
      total: 0,
      payment: null,
      earlier: [{ month: "2026-06", remaining: 150_000 }],
    }),
  ]);
  await pay("2026-06", 200_000);
  expect((await s.month("2026-07")).students).toEqual([]);
});

it("validates input", async () => {
  const s = await setup();
  await s.send("GET", "/teacher/schedule?from=2027-01-01&to=2027-12-31", undefined, 400);
  await s.send("GET", "/teacher/tuition?month=2027-13", undefined, 400);
  const bad = { ...SLOT, studentId: s.an.id };
  await s.send("POST", "/teacher/slots", { ...bad, startMinute: 23 * 60 }, 400);
  await s.send("POST", "/teacher/slots", { ...bad, fee: -1 }, 400);
  await s.send("POST", "/teacher/slots", { ...bad, startsOn: "2027-02-30" }, 400);
});
