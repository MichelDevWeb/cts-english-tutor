import { createDb } from "@cts/db";
import { createApp } from "./app";
import { createAuth } from "./auth/auth";
import type { Bindings, Deps } from "./env";

// One Deps per isolate: env bindings are stable for the isolate's lifetime.
const cache = new WeakMap<Bindings, Deps>();

function getDeps(env: Bindings): Deps {
  let deps = cache.get(env);
  if (!deps) {
    const db = createDb(env.DB);
    const auth = createAuth(db, {
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
      trustedOrigins: (env.TRUSTED_ORIGINS ?? "")
        .split(",")
        .map((o) => o.trim())
        .filter(Boolean),
    });
    deps = { db, auth };
    cache.set(env, deps);
  }
  return deps;
}

/** Cloudflare Workers entry point. `wrangler dev` runs it locally, `wrangler deploy` ships it. */
export default createApp(getDeps);
