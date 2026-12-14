import type { Role } from "./roles";
import type { CreateInviteInput, CreateStudentInput, RedeemInviteInput } from "./accounts";
import type { AiJobView, CreateSampleJobInput } from "./jobs";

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
}

export interface StudentSummary {
  id: string;
  name: string;
  username: string | null;
  gradeId: string;
  teacherId: string;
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

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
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
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new ApiError(res.status, err.error ?? "http_error");
    }
    return (await res.json()) as T;
  }

  return {
    me: () => request<Me>("GET", "/me"),
    listStudents: () => request<{ students: StudentSummary[] }>("GET", "/teacher/students"),
    createStudent: (input: CreateStudentInput) =>
      request<CreatedStudent>("POST", "/teacher/students", input),
    createInvite: (input: Partial<CreateInviteInput> & Pick<CreateInviteInput, "gradeLevel">) =>
      request<Invite>("POST", "/teacher/invites", input),
    redeemInvite: (input: RedeemInviteInput) =>
      request<CreatedStudent>("POST", "/invites/redeem", input),
    createSampleJob: (input: CreateSampleJobInput) =>
      request<{ job: AiJobView }>("POST", "/jobs/sample", input),
    listJobs: () => request<{ jobs: AiJobView[] }>("GET", "/jobs"),
    getJob: (id: string) => request<{ job: AiJobView }>("GET", `/jobs/${encodeURIComponent(id)}`),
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
