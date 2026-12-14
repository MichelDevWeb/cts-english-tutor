import type { Db } from "@cts/db";
import { schema } from "@cts/db";
import { expo } from "@better-auth/expo";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { username } from "better-auth/plugins/username";
import { hashPassword, verifyPassword } from "./password";

export interface AuthConfig {
  secret: string;
  baseURL: string;
  trustedOrigins: string[];
}

/** Placeholder email for students, who sign in by username only. `.invalid` is never routable. */
export const studentEmail = (username: string) => `${username.toLowerCase()}@students.invalid`;

export const USERNAME_PATTERN = /^[a-z0-9_.]{3,30}$/;

export function createAuth(db: Db, config: AuthConfig) {
  return betterAuth({
    secret: config.secret,
    baseURL: config.baseURL,
    basePath: "/api/auth",
    trustedOrigins: config.trustedOrigins,
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: {
        users: schema.users,
        sessions: schema.sessions,
        accounts: schema.accounts,
        verifications: schema.verifications,
      },
    }),
    user: {
      modelName: "users",
      additionalFields: {
        // Set only by our own routes (input: false): nobody can pick their own role.
        role: { type: "string", required: true, input: false, defaultValue: "student" },
      },
    },
    session: { modelName: "sessions", expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    account: { modelName: "accounts" },
    verification: { modelName: "verifications" },
    emailAndPassword: {
      enabled: true,
      // Accounts are created by admins (teachers) and teachers (students), never by public sign-up.
      disableSignUp: true,
      minPasswordLength: 8,
      password: { hash: hashPassword, verify: verifyPassword },
    },
    plugins: [
      // Lets the Expo app (no browser origin, cookies kept in SecureStore) use the same sessions.
      expo(),
      username({
        usernameValidator: (name) => USERNAME_PATTERN.test(name),
        displayUsername: false,
      }),
    ],
    advanced: { database: { generateId: () => crypto.randomUUID() } },
    telemetry: { enabled: false },
  });
}

export type Auth = ReturnType<typeof createAuth>;
