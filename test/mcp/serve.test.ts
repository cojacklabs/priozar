import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { afterEach, describe, expect, it } from "vitest";

const bin = path.resolve("bin/priozar.js");
let cleanup: (() => Promise<unknown>)[] = [];

afterEach(async () => {
  for (const step of cleanup.reverse()) await step();
  cleanup = [];
});

async function directory() {
  const made = await mkdtemp(path.join(tmpdir(), "priozar-serve-"));
  cleanup.push(() => rm(made, { recursive: true, force: true }));
  return made;
}

describe("priozar mcp", () => {
  it("serves the content and project tools over stdio", async () => {
    const project = await directory();
    const client = new Client({ name: "test", version: "0.0.0" });
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [bin, "mcp", "--project", project],
        env: { HOME: await directory() },
      }),
    );
    cleanup.push(() => client.close());

    const names = (await client.listTools()).tools.map((tool) => tool.name);
    expect(names).toEqual(
      expect.arrayContaining([
        "priozar_about",
        "get_doctrine",
        "validate_input",
        "project_attach",
        "build_context",
      ]),
    );
    expect(names).not.toContain("project_context");
    const about = await client.callTool({ name: "priozar_about" });
    const { version } = JSON.parse(await readFile("package.json", "utf8"));
    expect(JSON.stringify(about.content)).toContain(version);
    const status = await client.callTool({ name: "project_status" });
    expect(JSON.stringify(status.content)).toContain("project_attach");
  });

  it("keeps the MCP libraries out of the everyday CLI", async () => {
    const cli = await readFile("dist/cli.js", "utf8");
    expect(cli).not.toMatch(/from "(@modelcontextprotocol|ajv)/);
  });

  it("reports a missing project directory on stderr only", () => {
    const result = spawnSync(
      process.execPath,
      [bin, "mcp", "--project", "/no/such/place"],
      { encoding: "utf8", input: "" },
    );
    expect(result.status).not.toBe(0);
    expect(result.stdout).toBe("");
    expect(result.stderr).toContain("Not a directory");
  });
});
