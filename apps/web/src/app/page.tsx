import { homePathForRole } from "@cts/shared";
import { redirect } from "next/navigation";
import { getMe } from "@/lib/session";

/** Entry: send each user to their own area. */
export default async function HomePage() {
  const me = await getMe();
  redirect(me ? homePathForRole(me.role) : "/login");
}
