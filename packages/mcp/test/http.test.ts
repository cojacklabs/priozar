import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createStreamableHttpHandler } from "../src/index.js";

let server: Server;
let url: URL;

beforeAll(async () => {
  const handle = createStreamableHttpHandler({
    allowedOrigins: ["https://priozar.sh"],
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
    expect(names).toHaveLength(10);
    for (const local of [
      "project_status",
      "project_recap",
      "project_context",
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
});
