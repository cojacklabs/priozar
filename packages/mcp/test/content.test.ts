import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { beforeAll, describe, expect, it } from "vitest";

import {
  createContentResources,
  createContentTools,
  createPriozarMcpServer,
  loadContentBundle,
} from "../src/index.js";

const bundle = loadContentBundle();
let client: Client;

beforeAll(async () => {
  const server = createPriozarMcpServer({
    tier: "anonymous",
    bundleHash: bundle.hash,
    tools: createContentTools(bundle),
    resources: createContentResources(bundle),
  });
  client = new Client({ name: "test", version: "0.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
});

async function call(name: string, args: Record<string, unknown> = {}) {
  const result = await client.callTool({ name, arguments: args });
  return {
    isError: result.isError === true,
    text: (result.content as { text: string }[])[0]?.text ?? "",
  };
}

describe("content bundle", () => {
  it("matches what the generator produces from the CLI sources", async () => {
    const script = fileURLToPath(
      new URL("../../../scripts/build_mcp_content.mjs", import.meta.url),
    );
    await expect(
      promisify(execFile)(process.execPath, [script, "--check"]),
    ).resolves.toBeDefined();
  }, 120_000);

  it("reaches every bundled item through its get tool", async () => {
    for (const { name, content } of bundle.doctrines) {
      expect((await call("get_doctrine", { name })).text).toBe(content);
    }
    for (const { id } of bundle.schemas) {
      expect((await call("get_schema", { id })).isError).toBe(false);
    }
    for (const { id, text } of bundle.cliReference) {
      expect((await call("get_cli_reference", { section: id })).text).toBe(
        text,
      );
    }
    for (const { agent } of bundle.guides) {
      expect((await call("get_setup_guide", { agent })).text).toContain(
        `# Priozar setup for ${agent}`,
      );
    }
  });

  it("documents every command, with its switches, as command-<name>", async () => {
    const strategy = await call("get_cli_reference", {
      section: "command-strategy",
    });
    expect(strategy.text).toContain("## priozar strategy assess");
    expect(strategy.text).toContain("`--release-constraint`");
    const ids = bundle.cliReference.map(({ id }) => id);
    for (const name of ["status", "decide", "memory", "bootstrap"]) {
      expect(ids).toContain(`command-${name}`);
    }
  });

  it("installs hooks only for agents with automatic setup", async () => {
    const claude = await call("get_setup_guide", { agent: "claude" });
    expect(claude.text).toContain("priozar check --install --agent claude");
    expect(claude.text).toContain("enforcement for this agent: hard");
    const generic = await call("get_setup_guide", { agent: "generic" });
    expect(generic.text).toContain("priozar contract generate generic");
    expect(generic.text).not.toContain("--install --agent generic");
  });

  it("refuses names outside the bundle", async () => {
    expect((await call("get_doctrine", { name: "../secret" })).isError).toBe(
      true,
    );
    expect((await call("get_schema", { id: "nope" })).isError).toBe(true);
  });

  it("finds a documented command and caps results", async () => {
    const { results } = JSON.parse(
      (await call("search_docs", { query: "attach repository" })).text,
    ) as { results: { source: string; excerpt: string }[] };
    expect(results.length).toBeGreaterThan(0);
    expect(results.length).toBeLessThanOrEqual(10);
    expect(results.some((item) => /attach/i.test(item.excerpt))).toBe(true);
    expect(
      JSON.parse((await call("search_docs", { query: "zzqqxx" })).text),
    ).toEqual({ results: [] });
    expect(
      (await call("search_docs", { query: "a".repeat(201) })).isError,
    ).toBe(true);
  });

  it("keeps every response well under the client token cap", async () => {
    const { tools } = await client.listTools();
    expect(tools).toHaveLength(9);
    const largest = Math.max(
      ...bundle.guides.map((guide) => guide.text.length),
      ...bundle.cliReference.map((section) => section.text.length),
    );
    // Roughly four characters per token; the design limit is 20,000 tokens.
    expect(largest).toBeLessThan(80_000);
  });

  it("offers the same documents as resources", async () => {
    const { resources } = await client.listResources();
    expect(resources).toHaveLength(
      bundle.doctrines.length + bundle.schemas.length + bundle.guides.length,
    );
    const read = await client.readResource({
      uri: `priozar://doctrines/${bundle.doctrines[0]?.name}`,
    });
    expect(read.contents[0]).toMatchObject({
      text: bundle.doctrines[0]?.content,
    });
  });
});

describe("get_upgrade_guide", () => {
  it("returns the latest release without a version", async () => {
    const result = JSON.parse((await call("get_upgrade_guide")).text) as {
      from: null;
      to: string;
      steps: { version: string }[];
    };
    expect(result.from).toBeNull();
    expect(result.steps.map((step) => step.version)).toEqual([result.to]);
  });

  it("returns the releases after a version, oldest first", async () => {
    const result = JSON.parse(
      (await call("get_upgrade_guide", { from: "v0.3.0" })).text,
    ) as { steps: { version: string; actions: { level: string }[] }[] };
    expect(result.steps[0]?.version).toBe("0.3.1");
    expect(result.steps.some((step) => step.version === "0.3.0")).toBe(false);
    expect(result.steps[0]?.actions[0]?.level).toBe("required");
  });

  it("refuses a version that is not a version", async () => {
    expect((await call("get_upgrade_guide", { from: "latest" })).isError).toBe(
      true,
    );
  });
});
