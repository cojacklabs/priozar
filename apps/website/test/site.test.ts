import { afterEach, describe, expect, it, vi } from "vitest";

const load = async () => {
  vi.resetModules();
  return (await import("../src/data/site.js")).MCP_URL;
};

describe("MCP address", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is the production address unless a deployment sets one", async () => {
    vi.stubEnv("MCP_PUBLIC_URL", "");
    expect(await load()).toBe("https://mcp.priozar.sh/mcp");
  });

  it("can be set for a staging build", async () => {
    vi.stubEnv("MCP_PUBLIC_URL", "https://beta.priozar.sh/mcp");
    expect(await load()).toBe("https://beta.priozar.sh/mcp");
    const { KICKSTART_PROMPT } = await import("../src/data/site.js");
    expect(KICKSTART_PROMPT).toContain("https://beta.priozar.sh/agents.md");
  });
});
