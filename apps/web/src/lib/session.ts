import "server-only";
import { ApiError, createApiClient, homePathForRole, type Me, type Role } from "@cts/shared";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

const API_URL = process.env.API_URL ?? "http://localhost:8787";

/** API client for server components: forwards the visitor's session cookie. */
export async function serverApi() {
  const cookie = (await headers()).get("cookie") ?? "";
  return createApiClient({ baseUrl: API_URL, headers: () => ({ cookie }) });
}

/** The signed-in user, or null. */
export async function getMe(): Promise<Me | null> {
  try {
    return await (await serverApi()).me();
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) return null;
    throw err;
  }
}

/** Require a session with one of `roles`; otherwise send to login or to the user's own area. */
export async function requireRole(...roles: Role[]): Promise<Me> {
  const me = await getMe();
  if (!me) redirect("/login");
  if (!roles.includes(me.role)) redirect(homePathForRole(me.role));
  return me;
}
