import { readFile } from "node:fs/promises";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  PACKAGE_VERSION,
  SERVER_INSTRUCTIONS,
  createPriozarMcpServer,
  defineTool,
} from "../src/index.js";

async function connect(options: Parameters<typeof createPriozarMcpServer>[0]) {
  const server = createPriozarMcpServer(options);
  const client = new Client({ name: "test", version: "0.0.0" });
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);
  return { client, server };
}

const echo = defineTool({
  name: "echo_word",
  title: "Echo a word",
  description: "Return the word it is given.",
  inputShape: { word: z.string().max(20) },
  run: (input) => String(input.word),
});

describe("createPriozarMcpServer", () => {
  it("keeps the exported version equal to the package version", async () => {
    const manifest = JSON.parse(
      await readFile(new URL("../package.json", import.meta.url), "utf8"),
    ) as { version: string };
    expect(PACKAGE_VERSION).toBe(manifest.version);
  });

  it("registers every tool read-only, closed-world and non-destructive", async () => {
    const { client } = await connect({ tier: "anonymous", tools: [echo] });
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "echo_word",
      "priozar_about",
    ]);
    for (const tool of tools) {
      expect(tool.annotations).toMatchObject({
        readOnlyHint: true,
        destructiveHint: false,
        openWorldHint: false,
      });
    }
  });

  it("lets only a tool that declares it change files", async () => {
    const save = defineTool({ ...echo, name: "save_word", writes: true });
    const { client } = await connect({ tier: "local", tools: [echo, save] });
    const { tools } = await client.listTools();
    const readOnly = Object.fromEntries(
      tools.map((tool) => [tool.name, tool.annotations?.readOnlyHint]),
    );
    expect(readOnly).toMatchObject({ echo_word: true, save_word: false });
  });

  it("does not call itself read-only when a tool changes files", async () => {
    const save = defineTool({ ...echo, name: "save_word", writes: true });
    const { client } = await connect({ tier: "local", tools: [save] });
    expect(client.getInstructions()).not.toContain("read-only");
    expect(client.getInstructions()).toContain("project_attach");
    const about = await client.callTool({ name: "priozar_about" });
    expect(JSON.stringify(about.content)).toContain('readOnly\\": false');
  });

  it("describes itself through priozar_about", async () => {
    const { client } = await connect({
      tier: "anonymous",
      tools: [echo],
      bundleHash: "abc",
    });
    const result = await client.callTool({
      name: "priozar_about",
      arguments: {},
    });
    const text = (result.content as { text: string }[])[0]?.text ?? "";
    expect(JSON.parse(text)).toEqual({
      name: "priozar-mcp",
      version: PACKAGE_VERSION,
      tier: "anonymous",
      readOnly: true,
      bundleHash: "abc",
      tools: ["echo_word", "priozar_about"],
    });
  });

  it("rejects unknown arguments instead of ignoring them", async () => {
    const { client } = await connect({ tier: "anonymous", tools: [echo] });
    const result = await client.callTool({
      name: "echo_word",
      arguments: { word: "hi", path: "/etc/passwd" },
    });
    expect(result.isError).toBe(true);
  });

  it("reports a failing tool as an error result without leaking a stack", async () => {
    const boom = defineTool({
      name: "boom",
      title: "Boom",
      description: "Always fails.",
      inputShape: {},
      run() {
        throw new Error("nope");
      },
    });
    const { client } = await connect({ tier: "anonymous", tools: [boom] });
    const result = await client.callTool({ name: "boom", arguments: {} });
    expect(result.isError).toBe(true);
    expect(JSON.stringify(result.content)).toBe(
      JSON.stringify([{ type: "text", text: "nope" }]),
    );
  });

  it("refuses duplicate tool names and invalid names", () => {
    expect(() =>
      createPriozarMcpServer({ tier: "anonymous", tools: [echo, echo] }),
    ).toThrow(/Duplicate/);
    expect(() =>
      defineTool({
        name: "Bad Name",
        title: "x",
        description: "x",
        inputShape: {},
        run: () => "",
      }),
    ).toThrow(/Invalid MCP tool name/);
  });

  it("opens the instructions with a self-contained read-only statement", () => {
    const opening = SERVER_INSTRUCTIONS.slice(0, 512);
    expect(opening).toContain("Priozar");
    expect(opening).toContain("read-only");
    expect(opening).toContain("priozar_about");
  });
});
