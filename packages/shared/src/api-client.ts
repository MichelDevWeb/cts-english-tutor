import type { Role, TeacherApprovalStatus } from "./roles";
import type {
  CreateInviteInput,
  CreateStudentInput,
  CreateTeacherInput,
  RedeemInviteInput,
  RegisterTeacherInput,
  ReviewTeacherInput,
  TeacherProfileView,
  UpdateStudentInput,
  UpdateTeacherInput,
  UpdateTeacherProfileInput,
} from "./accounts";
import type { CurriculumOverview } from "./curriculum";
import type {
  CompleteUploadInput,
  CreateUploadInput,
  DocumentView,
  ListDocumentsQuery,
  UnitOption,
  UploadPlan,
} from "./documents";
import type { AiJobView, CreateSampleJobInput } from "./jobs";
import type { ExtractionView } from "./extraction";
import type {
  AssignmentView,
  CreateAssignmentsInput,
  CreateQuestionInput,
  CreateQuestionSetInput,
  ListQuestionsQuery,
  MyAssignmentView,
  QuestionSetView,
  QuestionStatus,
  QuestionView,
} from "./question-bank";
import type { AttemptView, SaveAnswersInput } from "./attempts";
import type {
  GradeAnswerInput,
  QuestionStat,
  StudentProgressRow,
  StudentResultsView,
  StudentReviewView,
  TeacherAttemptView,
} from "./results";
import type {
  CreateExamInput,
  CreateSessionInput,
  CreateSlotInput,
  MyScheduleView,
  SaveExamInput,
  SaveSessionInput,
  ScheduleQuery,
  SessionView,
  TeacherScheduleView,
  UpdateSlotInput,
} from "./schedule";
import type { TuitionPayment, TuitionView } from "./tuition";

/**
 * Typed client for the CTS API (apps/api), shared by web and mobile.
 * Request bodies use the same Zod-inferred types the API validates with.
 */

export interface Me {
  id: string;
  role: Role;
  name: string;
  username: string | null;
  email: string | null;
  image?: string | null;
  teacherStatus?: TeacherApprovalStatus | null;
}

export interface StudentSummary {
  id: string;
  name: string;
  username: string | null;
  gradeId: string;
  teacherId: string;
  parentName?: string | null;
  parentPhone?: string | null;
  notes?: string | null;
}

export interface CreatedStudent {
  id: string;
  name: string;
  username: string;
  gradeLevel: number;
}

export interface Invite {
  code: string;
  gradeLevel: number;
  expiresAt: string;
}

export interface InviteSummary {
  id: string;
  code: string;
  gradeLevel: number;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
}

export interface TeacherSummary {
  id: string;
  name: string;
  email: string | null;
  image: string | null;
  status: TeacherApprovalStatus;
  phone: string | null;
  bankName: string | null;
  bankAccountNumber: string | null;
  bankAccountHolder: string | null;
  address: string | null;
  bio: string | null;
  gradeLevels: number[];
  rejectionReason: string | null;
  studentCount: number;
  createdAt: string;
}

export interface AdminOverview {
  teacherCount: number;
  pendingTeacherCount: number;
  studentCount: number;
  activeJobCount: number;
  failedJobCount: number;
  aiCostTodayMicroUsd: number;
  aiCostMonthMicroUsd: number;
  aiDailyCapUsd: number;
  month: string;
  tuitionCollectedVnd: number;
  tuitionDueVnd: number;
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    /** The parsed error body, e.g. `{ error: "duplicate", document }`. */
    readonly body: Record<string, unknown> = {},
  ) {
    super(`${status} ${code}`);
  }
}

export interface ApiClientOptions {
  /** Origin of the API (or of the web app that proxies /api). "" means same origin. */
  baseUrl: string;
  /** Extra headers per request, e.g. the session cookie on mobile or server-side rendering. */
  headers?: () => Record<string, string> | undefined | Promise<Record<string, string> | undefined>;
  fetch?: typeof fetch;
}

/** `?a=1&b=2` from the defined values, or "". */
export function queryString(query: object): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(query)) {
    if (v !== undefined && v !== null && v !== "") params.set(k, String(v));
  }
  const s = params.toString();
  return s ? `?${s}` : "";
}

export function createApiClient(opts: ApiClientOptions) {
  const doFetch = opts.fetch ?? fetch;

  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { ...(await opts.headers?.()) };
    if (body !== undefined) headers["content-type"] = "application/json";
    // A variable, not an inline literal: Workers' RequestInit type has no `credentials`,
    // and browsers need it to send cookies cross-origin (Expo web in development).
    const init = {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "include" as const,
    };
    const res = await doFetch(`${opts.baseUrl}/api${path}`, init);
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as Record<string, unknown>;
      throw new ApiError(res.status, typeof err.error === "string" ? err.error : "http_error", err);
    }
    return (await res.json()) as T;
  }

  return {
    me: () => request<Me>("GET", "/me"),
    registerTeacher: (input: RegisterTeacherInput) =>
      request<TeacherProfileView>("POST", "/teacher/register", input),
    getTeacherProfile: () => request<TeacherProfileView>("GET", "/teacher/profile"),
    updateTeacherProfile: (input: UpdateTeacherProfileInput) =>
      request<TeacherProfileView>("PATCH", "/teacher/profile", input),
    adminOverview: (month?: string) =>
      request<AdminOverview>("GET", `/admin/overview${queryString({ month })}`),
    listTeachers: () => request<{ teachers: TeacherSummary[] }>("GET", "/admin/teachers"),
    createTeacher: (input: CreateTeacherInput) =>
      request<{ id: string; name: string; email: string }>("POST", "/admin/teachers", input),
    updateTeacher: (id: string, input: UpdateTeacherInput) =>
      request<{ id: string; name: string; email: string }>(
        "PATCH",
        `/admin/teachers/${encodeURIComponent(id)}`,
        input,
      ),
    reviewTeacher: (id: string, input: ReviewTeacherInput) =>
      request<TeacherProfileView>("POST", `/admin/teachers/${encodeURIComponent(id)}/review`, input),
    listStudents: () => request<{ students: StudentSummary[] }>("GET", "/teacher/students"),
    getStudent: (id: string) =>
      request<StudentSummary>("GET", `/teacher/students/${encodeURIComponent(id)}`),
    updateStudent: (id: string, input: UpdateStudentInput) =>
      request<StudentSummary>("PATCH", `/teacher/students/${encodeURIComponent(id)}`, input),
    myReview: () => request<StudentReviewView>("GET", "/me/review"),
    createStudent: (input: CreateStudentInput) =>
      request<CreatedStudent>("POST", "/teacher/students", input),
    createInvite: (input: Partial<CreateInviteInput> & Pick<CreateInviteInput, "gradeLevel">) =>
      request<Invite>("POST", "/teacher/invites", input),
    listInvites: () => request<{ invites: InviteSummary[] }>("GET", "/teacher/invites"),
    redeemInvite: (input: RedeemInviteInput) =>
      request<CreatedStudent>("POST", "/invites/redeem", input),
    createSampleJob: (input: CreateSampleJobInput) =>
      request<{ job: AiJobView }>("POST", "/jobs/sample", input),
    listJobs: () => request<{ jobs: AiJobView[] }>("GET", "/jobs"),
    getJob: (id: string) => request<{ job: AiJobView }>("GET", `/jobs/${encodeURIComponent(id)}`),
    listQuestions: (query: ListQuestionsQuery = {}) =>
      request<{ questions: QuestionView[] }>("GET", `/questions${queryString(query)}`),
    createQuestion: (input: CreateQuestionInput) =>
      request<{ question: QuestionView }>("POST", "/questions", input),
    setQuestionStatus: (id: string, status: QuestionStatus) =>
      request<{ question: QuestionView }>("PATCH", `/questions/${encodeURIComponent(id)}`, {
        status,
      }),
    listQuestionSets: () => request<{ sets: QuestionSetView[] }>("GET", "/question-sets"),
    getQuestionSet: (id: string) =>
      request<{
        set: QuestionSetView;
        questions: QuestionView[];
        assignments: AssignmentView[];
        questionStats: QuestionStat[];
      }>("GET", `/question-sets/${encodeURIComponent(id)}`),
    /** A student's submitted work on one of the teacher's sets. */
    getAttemptForTeacher: (id: string) =>
      request<{ attempt: TeacherAttemptView }>("GET", `/attempts/${encodeURIComponent(id)}`),
    /** points: null clears the teacher's score. */
    gradeAnswer: (attemptId: string, questionId: string, input: GradeAnswerInput) =>
      request<{ attempt: TeacherAttemptView }>(
        "PATCH",
        `/attempts/${encodeURIComponent(attemptId)}/answers/${encodeURIComponent(questionId)}`,
        input,
      ),
    classResults: () =>
      request<{ students: StudentProgressRow[] }>("GET", "/teacher/results/students"),
    studentResults: (id: string) =>
      request<StudentResultsView>("GET", `/teacher/results/students/${encodeURIComponent(id)}`),
    teacherSchedule: (query: ScheduleQuery) =>
      request<TeacherScheduleView>("GET", `/teacher/schedule${queryString(query)}`),
    tuition: (month: string) =>
      request<TuitionView>("GET", `/teacher/tuition${queryString({ month })}`),
    /** Records what the parents paid for a month; saving again replaces it. */
    savePayment: (studentId: string, month: string, input: TuitionPayment) =>
      request<{ id: string }>(
        "PUT",
        `/teacher/tuition/${encodeURIComponent(studentId)}/${month}`,
        input,
      ),
    deletePayment: (studentId: string, month: string) =>
      request<{ ok: true }>("DELETE", `/teacher/tuition/${encodeURIComponent(studentId)}/${month}`),
    createSlot: (input: CreateSlotInput) =>
      request<{ id: string }>("POST", "/teacher/slots", input),
    /** Changes the weekly lesson from `input.from` on; 409 `slot_ended` after its last day. */
    updateSlot: (id: string, input: UpdateSlotInput) =>
      request<{ id: string }>("PATCH", `/teacher/slots/${encodeURIComponent(id)}`, input),
    /** No more weekly lessons from `from` on. */
    stopSlot: (id: string, from: string) =>
      request<{ ok: true }>(
        "DELETE",
        `/teacher/slots/${encodeURIComponent(id)}${queryString({ from })}`,
      ),
    createSession: (input: CreateSessionInput) =>
      request<{ id: string }>("POST", "/teacher/sessions", input),
    /** Saves one lesson, stored already or still computed from its weekly slot. */
    saveSession: (
      session: Pick<SessionView, "id" | "slotId" | "slotDate">,
      input: SaveSessionInput,
    ) =>
      request<{ id: string }>(
        "PUT",
        session.id !== null
          ? `/teacher/sessions/${encodeURIComponent(session.id)}`
          : `/teacher/slots/${encodeURIComponent(session.slotId ?? "")}/sessions/${session.slotDate}`,
        input,
      ),
    /** One-off lessons only; 409 `weekly_session` for a lesson of a weekly slot. */
    deleteSession: (id: string) =>
      request<{ ok: true }>("DELETE", `/teacher/sessions/${encodeURIComponent(id)}`),
    createExam: (input: CreateExamInput) =>
      request<{ id: string }>("POST", "/teacher/exams", input),
    saveExam: (id: string, input: SaveExamInput) =>
      request<{ id: string }>("PUT", `/teacher/exams/${encodeURIComponent(id)}`, input),
    deleteExam: (id: string) =>
      request<{ ok: true }>("DELETE", `/teacher/exams/${encodeURIComponent(id)}`),
    mySchedule: (query: ScheduleQuery) =>
      request<MyScheduleView>("GET", `/me/schedule${queryString(query)}`),
    createQuestionSet: (input: CreateQuestionSetInput) =>
      request<{ set: QuestionSetView }>("POST", "/question-sets", input),
    assignQuestionSet: (id: string, input: CreateAssignmentsInput) =>
      request<{ assignments: AssignmentView[] }>(
        "POST",
        `/question-sets/${encodeURIComponent(id)}/assignments`,
        input,
      ),
    myAssignments: () => request<{ assignments: MyAssignmentView[] }>("GET", "/me/assignments"),
    /** Starts the assignment, or resumes its draft, or returns the result once submitted. */
    startAttempt: (assignmentId: string) =>
      request<{ attempt: AttemptView }>(
        "POST",
        `/me/assignments/${encodeURIComponent(assignmentId)}/attempt`,
        {},
      ),
    getAttempt: (id: string) =>
      request<{ attempt: AttemptView }>("GET", `/me/attempts/${encodeURIComponent(id)}`),
    /** Saves a draft; 409 `already_submitted` after submitting. */
    saveAnswers: (id: string, input: SaveAnswersInput) =>
      request<{ saved: number }>("PUT", `/me/attempts/${encodeURIComponent(id)}/answers`, input),
    submitAttempt: (id: string, input: SaveAnswersInput) =>
      request<{ attempt: AttemptView }>(
        "POST",
        `/me/attempts/${encodeURIComponent(id)}/submit`,
        input,
      ),
    curriculumOverview: () => request<CurriculumOverview>("GET", "/curriculum/overview"),
    listUnits: (gradeLevel: number) =>
      request<{ units: UnitOption[] }>("GET", `/curriculum/units?gradeLevel=${gradeLevel}`),
    listDocuments: (query: ListDocumentsQuery = {}) =>
      request<{ documents: DocumentView[] }>("GET", `/documents${queryString(query)}`),
    getDocument: (id: string) =>
      request<{ document: DocumentView }>("GET", `/documents/${encodeURIComponent(id)}`),
    /** 409 `already_running` or `already_extracted` (ApiError). */
    startExtraction: (id: string) =>
      request<{ job: AiJobView }>("POST", `/documents/${encodeURIComponent(id)}/extract`),
    getExtraction: (id: string) =>
      request<ExtractionView>("GET", `/documents/${encodeURIComponent(id)}/extraction`),
    /** 409 `duplicate` (ApiError) when the teacher already has this document. */
    createUpload: (input: CreateUploadInput) =>
      request<UploadPlan>("POST", "/documents/uploads", input),
    completeUpload: (input: CompleteUploadInput) =>
      request<{ document: DocumentView }>("POST", "/documents", input),
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

/** Where each role lands after signing in. */
export function homePathForRole(role: Role): string {
  switch (role) {
    case "admin":
      return "/admin";
    case "teacher":
      return "/teacher";
    case "student":
      return "/student";
    default:
      return "/login";
  }
}

/** Teachers sign in with an email, students with a username. */
export function signInPath(identifier: string): {
  path: string;
  body: (password: string) => Record<string, string>;
} {
  const id = identifier.trim();
  return id.includes("@")
    ? { path: "/sign-in/email", body: (password) => ({ email: id.toLowerCase(), password }) }
    : { path: "/sign-in/username", body: (password) => ({ username: id.toLowerCase(), password }) };
}
