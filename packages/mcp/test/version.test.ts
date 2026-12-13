import { describe, expect, it, vi } from "vitest";

vi.mock("node:fs", async (original) => ({
  ...(await original<typeof import("node:fs")>()),
  readFileSync: () => JSON.stringify({ version: "9.9.9" }),
}));

describe("PACKAGE_VERSION", () => {
  it("follows package.json, so a release bump needs no code change", async () => {
    const { PACKAGE_VERSION } = await import("../src/server.js");
    expect(PACKAGE_VERSION).toBe("9.9.9");
  });
});
