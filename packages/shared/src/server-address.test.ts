import { describe, expect, it } from "vitest";
import { parseServerAddress } from "./server-address";

describe("parseServerAddress", () => {
  it("fills in http and the dev port", () => {
    expect(parseServerAddress(" 192.168.1.10 ")).toBe("http://192.168.1.10:8787");
    expect(parseServerAddress("192.168.1.10:9000")).toBe("http://192.168.1.10:9000");
    expect(parseServerAddress("https://API.example.com/")).toBe("https://api.example.com");
  });

  it("refuses what is not an address", () => {
    for (const bad of ["", "a b", "http://", "ftp://x", "user@host", "host/path"])
      expect(parseServerAddress(bad), bad).toBeNull();
  });
});
