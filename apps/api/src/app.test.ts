import { describe, expect, it } from "vitest";
import { app } from "./app";

describe("api", () => {
  it("responds to /health", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", service: "api" });
  });

  it("lists roles from the shared package", async () => {
    const res = await app.request("/meta/roles");
    const body = (await res.json()) as { roles: string[] };
    expect(body.roles).toContain("teacher");
    expect(body.roles).toContain("student");
  });
});
