import { createApiClient } from "@cts/shared";

/** API client for client components: same origin, through the /api proxy. */
export const browserApi = createApiClient({ baseUrl: "" });
