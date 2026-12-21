import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { Ajv2020 } from "ajv/dist/2020.js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import {
  anonymousToolNames,
  createStreamableHttpHandler,
  loadContentBundle,
  type McpCall,
} from "../src/index.js";

const seen: McpCall[] = [];
let admitting = true;

let server: Server;
let url: URL;

beforeAll(async () => {
  const handle = createStreamableHttpHandler({
    allowedOrigins: ["https://priozar.sh"],
    admit: (call) => {
      seen.push(call);
      return admitting;
    },
  });
  server = createServer((request, response) => void handle(request, response));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  url = new URL(`http://127.0.0.1:${port}/mcp`);
});

afterAll(async () => {
  server.closeAllConnections();
  await new Promise((resolve) => server.close(resolve));
});

const listTools = { jsonrpc: "2.0", id: 1, method: "tools/list", params: {} };

function post(body: string, headers: Record<string, string> = {}) {
  return fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...headers,
    },
    body,
  });
}

describe("Streamable HTTP handler", () => {
  it("serves an MCP client with content tools only and no session", async () => {
    const client = new Client({ name: "http", version: "0.0.0" });
    const transport = new StreamableHTTPClientTransport(url);
    await client.connect(transport);
    const { tools } = await client.listTools();
    const names = tools.map((tool) => tool.name);
    expect(names).toHaveLength(11);
    for (const local of [
      "project_status",
      "project_recap",
      "project_context",
      "list_memory",
      "get_memory",
      "propose_memory",
      "check_path",
    ]) {
      expect(names).not.toContain(local);
    }
    expect(tools.every((tool) => tool.annotations?.readOnlyHint)).toBe(true);
    const about = await client.callTool({
      name: "priozar_about",
      arguments: {},
    });
    expect(JSON.stringify(about.content)).toContain("anonymous");
    expect(transport.sessionId).toBeUndefined();
    await client.close();
  });

  it("answers a call with no earlier handshake", async () => {
    const response = await post(JSON.stringify(listTools));
    expect(response.status).toBe(200);
    expect(response.headers.get("mcp-session-id")).toBeNull();
  });

  it("refuses other methods", async () => {
    for (const method of ["GET", "DELETE"]) {
      const response = await fetch(url, { method });
      expect(response.status).toBe(405);
      expect(response.headers.get("allow")).toBe("POST");
    }
  });

  it("refuses oversized, malformed and batched bodies", async () => {
    expect((await post(`"${"x".repeat(70_000)}"`)).status).toBe(413);
    expect((await post("{not json")).status).toBe(400);
    const batch = await post(JSON.stringify([listTools, listTools]));
    expect(batch.status).toBe(400);
    await expect(batch.text()).resolves.toContain("Batched");
  });

  it("checks the Origin header when one is sent", async () => {
    const body = JSON.stringify(listTools);
    expect((await post(body, { origin: "https://evil.example" })).status).toBe(
      403,
    );
    expect((await post(body, { origin: "https://priozar.sh" })).status).toBe(
      200,
    );
  });

  it("tells the deployment only names it defines", async () => {
    seen.length = 0;
    await post(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/call",
        params: { name: "secret-marker", arguments: { a: "secret-marker" } },
      }),
    );
    await post(
      JSON.stringify({ jsonrpc: "2.0", id: 2, method: "secret-marker" }),
    );
    expect(seen).toEqual([
      { method: "tools/call", tool: "unknown" },
      { method: "other", tool: null },
    ]);
  });

  it("answers 429 when the deployment refuses a call", async () => {
    admitting = false;
    try {
      const response = await post(JSON.stringify(listTools));
      expect(response.status).toBe(429);
      expect(response.headers.get("retry-after")).toBe("60");
    } finally {
      admitting = true;
    }
  });

  it("lists exactly the tools the anonymous server offers", async () => {
    const response = await post(JSON.stringify(listTools));
    const body = (await response.json()) as {
      result: { tools: { name: string }[] };
    };
    expect(body.result.tools.map((tool) => tool.name).sort()).toEqual(
      anonymousToolNames(loadContentBundle()).sort(),
    );
  });
});

describe("request cost", () => {
  it("compiles the schemas once, not for every request", async () => {
    const compile = vi.spyOn(Ajv2020.prototype, "compile");
    const handle = createStreamableHttpHandler({ allowedOrigins: "any" });
    const extra = createServer((request, response) => {
      void handle(request, response);
    });
    await new Promise<void>((resolve) => extra.listen(0, "127.0.0.1", resolve));
    const { port } = extra.address() as AddressInfo;
    const atStart = compile.mock.calls.length;
    for (let i = 0; i < 2; i += 1) {
      const response = await fetch(`http://127.0.0.1:${port}/mcp`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify(listTools),
      });
      expect(response.status).toBe(200);
    }
    expect(compile.mock.calls.length).toBe(atStart);
    extra.closeAllConnections();
    await new Promise((resolve) => extra.close(resolve));
    compile.mockRestore();
  });
});
