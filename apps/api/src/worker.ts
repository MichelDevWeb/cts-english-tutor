import { createDb } from "@cts/db";
import { createApp, trustedOrigins } from "./app";
import { createAuth } from "./auth/auth";
import type { Bindings, Deps } from "./env";
import { r2FileStore } from "./lib/storage";

// One Deps per isolate: env bindings are stable for the isolate's lifetime.
const cache = new WeakMap<Bindings, Deps>();

function getDeps(env: Bindings): Deps {
  let deps = cache.get(env);
  if (!deps) {
    const db = createDb(env.DB);
    const auth = createAuth(db, {
      secret: env.BETTER_AUTH_SECRET,
      baseURL: env.BETTER_AUTH_URL,
      trustedOrigins: trustedOrigins(env),
    });
    deps = {
      db,
      auth,
      enqueue: async (message) => {
        await env.AI_QUEUE.send(message);
      },
      files: r2FileStore(env.FILES),
      uploadSecret: env.BETTER_AUTH_SECRET,
      uploadBaseUrl: (env.UPLOAD_BASE_URL ?? "").replace(/\/+$/, ""),
    };
    cache.set(env, deps);
  }
  return deps;
}

/** Cloudflare Workers entry point. `wrangler dev` runs it locally, `wrangler deploy` ships it. */
export default createApp(getDeps);
