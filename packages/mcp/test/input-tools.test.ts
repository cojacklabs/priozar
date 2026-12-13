import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { beforeAll, describe, expect, it } from "vitest";

import {
  INPUT_LIMITS,
  createInputTools,
  createPriozarMcpServer,
  loadContentBundle,
} from "../src/index.js";

const bundle = loadContentBundle();
let client: Client;

beforeAll(async () => {
  const server = createPriozarMcpServer({
    tier: "anonymous",
    tools: createInputTools(bundle),
  });
  client = new Client({ name: "test", version: "0.0.0" });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
});

async function call(name: string, args: Record<string, unknown>) {
  const result = await client.callTool({ name, arguments: args });
  return {
    isError: result.isError === true,
    text: (result.content as { text: string }[])[0]?.text ?? "",
  };
}

async function validate(schema: string, input: unknown) {
  const result = await call("validate_input", { schema, input });
  return result.isError
    ? { error: result.text }
    : (JSON.parse(result.text) as {
        valid: boolean;
        errors: { path: string; message: string }[];
        note: string;
      });
}

describe("validate_input", () => {
  it("compiles every bundled schema and rejects an empty object with a reason", async () => {
    for (const { id, schema } of bundle.schemas) {
      const result = await validate(id, {});
      expect(result).toHaveProperty("valid");
      if ((schema as { required?: string[] }).required?.length) {
        expect(result).toMatchObject({ valid: false });
      }
    }
  });

  it("names the failing path and says it only checks structure", async () => {
    const result = await validate("research-register", { nonsense: true });
    expect(result).toMatchObject({
      valid: false,
      note: expect.stringContaining("structure only"),
    });
    expect("errors" in result && result.errors.length).toBeGreaterThan(0);
  });

  it("refuses deep, oversized-string and oversized-total input before validating", async () => {
    let deep: unknown = "x";
    for (let level = 0; level <= INPUT_LIMITS.depth; level += 1) {
      deep = { deeper: deep };
    }
    await expect(validate("research-register", deep)).resolves.toEqual({
      error: expect.stringContaining("nests deeper"),
    });
    await expect(
      validate("research-register", {
        a: "x".repeat(INPUT_LIMITS.stringBytes + 1),
      }),
    ).resolves.toEqual({ error: expect.stringContaining("A string exceeds") });
    await expect(
      validate("research-register", {
        a: "x".repeat(30_000),
        b: "x".repeat(30_000),
        c: "x".repeat(30_000),
      }),
    ).resolves.toEqual({ error: expect.stringContaining("Input exceeds") });
  });

  it("does not accept a caller-supplied schema", async () => {
    const result = await call("validate_input", {
      schema: { type: "string", pattern: "(a+)+$" },
      input: {},
    });
    expect(result.isError).toBe(true);
  });
});

describe("generate_agent_instructions", () => {
  it("defaults to .priozar and returns the file the CLI writes", async () => {
    const result = JSON.parse(
      (await call("generate_agent_instructions", { agent: "claude" })).text,
    ) as { files: { path: string; content: string }[] };
    expect(result.files).toHaveLength(1);
    expect(result.files[0]?.path).toBe("CLAUDE.md");
    expect(result.files[0]?.content).toContain("priozar:claude:start");
    expect(result.files[0]?.content).toContain(".priozar/context/current.md");
  });

  it("names the legacy directory for unmigrated projects", async () => {
    const result = JSON.parse(
      (
        await call("generate_agent_instructions", {
          agent: "gemini",
          stateDirectory: ".autoforge",
        })
      ).text,
    ) as { files: { path: string; content: string }[] };
    expect(result.files.map((file) => file.path)).toEqual([
      "GEMINI.md",
      ".agents/rules/autoforge.md",
    ]);
    for (const file of result.files) {
      expect(file.content).toContain(".autoforge/context/current.md");
    }
  });

  it("refuses unknown agents and directories", async () => {
    expect(
      (await call("generate_agent_instructions", { agent: "generic" })).isError,
    ).toBe(true);
    expect(
      (
        await call("generate_agent_instructions", {
          agent: "claude",
          stateDirectory: "/etc",
        })
      ).isError,
    ).toBe(true);
  });
});
