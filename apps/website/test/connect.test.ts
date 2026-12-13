import { describe, expect, it } from "vitest";
import { CLIENTS } from "../src/data/clients.js";
import { MCP_URL, SETUP_COMMANDS } from "../src/data/site.js";
import { page } from "./dist.js";

describe("connect", () => {
  it("shows every client's settings on the home page without scripts", () => {
    const panel = page("/").querySelector("#connect")!;
    for (const client of CLIENTS)
      for (const setting of client.settings)
        expect(panel.text).toContain(setting.code);
    expect(panel.querySelectorAll("[hidden]")).toHaveLength(0);
    expect(panel.text.replace(/\s+/g, " ")).toContain(
      "No account. The hosted address is read-only. The local server changes files in your project.",
    );
  });

  it("copies each setting without stray spaces or blank lines", () => {
    for (const client of CLIENTS) {
      const blocks = page(`/connect/${client.id}`)
        .querySelectorAll("pre")
        .map((block) => block.text);
      expect(blocks).toEqual(client.settings.map((setting) => setting.code));
    }
  });

  it("offers each client as a button", () => {
    expect(page("/").querySelectorAll("#connect button")).toHaveLength(4);
  });

  it("shows the headline and the project setup commands", () => {
    const home = page("/").text;
    expect(home).toContain(
      "Give your coding agents a memory that stays in your repo.",
    );
    for (const command of SETUP_COMMANDS) expect(home).toContain(command);
  });

  it("has JSON settings that parse", () => {
    const servers = CLIENTS.flatMap((c) => c.settings)
      .filter((s) => s.language === "json")
      .map((s) => JSON.parse(s.code).mcpServers.priozar);
    expect(servers).toEqual([
      {
        command: "npx",
        args: [
          "-y",
          "@cojacklabs/priozar",
          "mcp",
          "--project",
          "/path/to/your/project",
        ],
      },
      { serverUrl: MCP_URL },
    ]);
  });

  it("offers the local server first to clients that can run one", () => {
    const first = Object.fromEntries(
      CLIENTS.map((client) => [client.id, client.settings[0]!.code]),
    );
    const local = "priozar -- npx -y @cojacklabs/priozar mcp";
    expect(first["claude"]).toBe(`claude mcp add ${local}`);
    expect(first["grok-build"]).toBe(`grok mcp add ${local}`);
    expect(first["antigravity"]).toContain('"command": "npx"');
    expect(first["chatgpt"]).toBe(MCP_URL);
  });

  it("gives each client a guide with settings, limits and its source", () => {
    for (const client of CLIENTS) {
      const guide = page(`/connect/${client.id}`);
      for (const setting of client.settings)
        expect(guide.text).toContain(setting.code);
      for (const limit of client.limits) expect(guide.text).toContain(limit);
      expect(guide.querySelector(`a[href="${client.source}"]`)).not.toBeNull();
    }
  });

  it("states ChatGPT's limits on its guide", () => {
    const text = page("/connect/chatgpt").text;
    expect(text).toContain("Business");
    expect(text).toContain("mobile");
  });
});
