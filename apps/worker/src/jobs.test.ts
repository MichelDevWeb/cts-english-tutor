import { describe, expect, it } from "vitest";
import { handleJob } from "./jobs";

describe("handleJob", () => {
  it("handles a ping job", async () => {
    await expect(handleJob({ type: "ping", message: "xin chào" })).resolves.toEqual({
      ok: true,
      echo: "xin chào",
      model: "claude-opus-5-5",
    });
  });
});
