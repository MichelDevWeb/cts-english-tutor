import { describe, expect, it } from "vitest";
import { ApiError, createApiClient, homePathForRole, messages, signInPath } from "./index";

describe("api client", () => {
  it("calls /api paths with headers and parses JSON", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const client = createApiClient({
      baseUrl: "http://api.test",
      headers: () => ({ cookie: "a=b" }),
      fetch: async (url, init) => {
        calls.push({ url: String(url), init: init ?? {} });
        return Response.json({ id: "1", role: "student", name: "Lan" });
      },
    });
    const me = await client.me();
    expect(me.role).toBe("student");
    expect(calls[0]?.url).toBe("http://api.test/api/me");
    expect((calls[0]?.init.headers as Record<string, string>).cookie).toBe("a=b");
  });

  it("throws ApiError with the server's error code", async () => {
    const client = createApiClient({
      baseUrl: "",
      fetch: async () => Response.json({ error: "forbidden" }, { status: 403 }),
    });
    await expect(client.listStudents()).rejects.toMatchObject({ status: 403, code: "forbidden" });
    await expect(client.listStudents()).rejects.toBeInstanceOf(ApiError);
  });

  it("routes sign-in by identifier and roles to home pages", () => {
    expect(signInPath("Co.Mai@Example.com ").body("x")).toEqual({
      email: "co.mai@example.com",
      password: "x",
    });
    expect(signInPath("Lan.6A").path).toBe("/sign-in/username");
    expect(homePathForRole("teacher")).toBe("/teacher");
    expect(homePathForRole("student")).toBe("/student");
  });

  it("has the same message keys in every language", () => {
    const keys = (o: object, p = ""): string[] =>
      Object.entries(o).flatMap(([k, v]) =>
        typeof v === "string" ? [p + k] : keys(v as object, `${p}${k}.`),
      );
    expect(keys(messages("en")).sort()).toEqual(keys(messages("vi")).sort());
  });
});
