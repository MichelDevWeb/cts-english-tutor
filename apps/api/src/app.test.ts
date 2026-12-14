import { describe, expect, it } from "vitest";
import { createHarness } from "./test/harness";

describe("api", () => {
  it("responds to /health", async () => {
    const { call } = await createHarness();
    const res = await call("GET", "/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok", service: "api" });
  });

  it("lists roles from the shared package", async () => {
    const { call } = await createHarness();
    const body = (await (await call("GET", "/meta/roles")).json()) as { roles: string[] };
    expect(body.roles).toContain("teacher");
    expect(body.roles).toContain("student");
  });
});
