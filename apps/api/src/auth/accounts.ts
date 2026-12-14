import type { Role } from "@cts/shared";
import type { Auth } from "./auth";

/**
 * Create a user with an email/password account, bypassing public sign-up
 * (which is disabled). Callers must already have checked who is allowed to do this.
 */
export async function createUserWithPassword(
  auth: Auth,
  input: { name: string; email: string; username?: string; role: Role; password: string },
) {
  const ctx = await auth.$context;
  const user = await ctx.internalAdapter.createUser(
    {
      name: input.name,
      email: input.email,
      emailVerified: false,
      role: input.role,
      ...(input.username ? { username: input.username } : {}),
    },
    { method: "admin" },
  );
  await ctx.internalAdapter.linkAccount({
    userId: user.id,
    providerId: "credential",
    accountId: user.id,
    password: await ctx.password.hash(input.password),
  });
  return user;
}
