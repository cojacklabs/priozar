import { spawn } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { request as httpRequest, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { afterEach, describe, expect, it } from "vitest";

import { createApp, type LogEntry } from "../src/app.js";
import {
  DEFAULT_LIMITS,
  loadConfig,
  type ServiceLimits,
} from "../src/config.js";

const cleanup: (() => unknown)[] = [];
afterEach(async () => {
  for (const task of cleanup.splice(0)) await task();
});

async function start(
  limits: Partial<ServiceLimits> = {},
  trustedProxyHops = 0,
) {
  const logs: LogEntry[] = [];
  const server: Server = createApp({
    config: {
      port: 0,
      allowedOrigins: [],
      trustedProxyHops,
      limits: { ...DEFAULT_LIMITS, ...limits },
    },
    log: (entry) => logs.push(entry),
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  cleanup.push(() => {
    server.closeAllConnections();
    server.close();
  });
  const { port } = server.address() as AddressInfo;
  return { base: `http://127.0.0.1:${port}`, port, logs };
}

function rpc(method: string, params: Record<string, unknown> = {}) {
  return JSON.stringify({ jsonrpc: "2.0", id: 1, method, params });
}

function tool(name: string, args: Record<string, unknown> = {}) {
  return rpc("tools/call", { name, arguments: args });
}

function post(
  base: string,
  body: string,
  headers: Record<string, string> = {},
) {
  return fetch(`${base}/mcp`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...headers,
    },
    body,
  });
}

/** Opens a request and never finishes its body. */
function stall(port: number) {
  const pending = httpRequest({
    host: "127.0.0.1",
    port,
    method: "POST",
    path: "/mcp",
    headers: { "content-type": "application/json", "content-length": "100" },
  });
  const status = new Promise<number | "closed">((resolve) => {
    pending.on("response", (response) => resolve(response.statusCode ?? 0));
    pending.on("error", () => resolve("closed"));
  });
  pending.write("{");
  cleanup.push(() => pending.destroy());
  return status;
}

describe("hosted service", () => {
  it("reports health with the version and bundle hash", async () => {
    const { base } = await start();
    const response = await fetch(`${base}/healthz`);
    expect(await response.json()).toMatchObject({
      status: "ok",
      bundleHash: expect.stringMatching(/^[0-9a-f]{64}$/),
    });
    expect(response.headers.get("strict-transport-security")).toContain(
      "max-age",
    );
    expect((await fetch(`${base}/.env`)).status).toBe(404);
  });

  it("answers MCP calls", async () => {
    const { base } = await start();
    const response = await post(base, tool("list_doctrines"));
    expect(response.status).toBe(200);
    await expect(response.text()).resolves.toContain("planning");
  });

  it("limits one source, then everyone, then one tool", async () => {
    const perSource = await start({ perSourcePerMinute: 2 });
    const statuses = [];
    for (let index = 0; index < 3; index += 1) {
      statuses.push((await post(perSource.base, rpc("tools/list"))).status);
    }
    expect(statuses).toEqual([200, 200, 429]);

    const global = await start({ globalPerMinute: 1 }, 1);
    const from = (address: string) =>
      post(global.base, rpc("tools/list"), { "x-forwarded-for": address });
    expect((await from("203.0.113.1")).status).toBe(200);
    expect((await from("203.0.113.2")).status).toBe(429);

    const perTool = await start({ perToolPerMinute: 1 });
    expect((await post(perTool.base, tool("list_doctrines"))).status).toBe(200);
    expect((await post(perTool.base, tool("list_doctrines"))).status).toBe(429);
    expect((await post(perTool.base, tool("list_schemas"))).status).toBe(200);
  });

  it("ignores a spoofed address unless a proxy is trusted", async () => {
    const untrusted = await start({ perSourcePerMinute: 1 });
    const send = (base: string, chain: string) =>
      post(base, rpc("tools/list"), { "x-forwarded-for": chain });
    expect((await send(untrusted.base, "198.51.100.1")).status).toBe(200);
    expect((await send(untrusted.base, "198.51.100.2")).status).toBe(429);

    // Behind one proxy only the last entry is the proxy's own observation.
    const trusted = await start({ perSourcePerMinute: 1 }, 1);
    expect((await send(trusted.base, "1.1.1.1, 198.51.100.9")).status).toBe(
      200,
    );
    expect((await send(trusted.base, "2.2.2.2, 198.51.100.9")).status).toBe(
      429,
    );
  });

  it("refuses work beyond the concurrency cap and drops slow uploads", async () => {
    const { base, port } = await start({
      concurrent: 1,
      requestTimeoutMs: 700,
    });
    const slow = stall(port);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect((await post(base, rpc("tools/list"))).status).toBe(503);
    expect([408, 503, "closed"]).toContain(await slow);
    expect((await post(base, rpc("tools/list"))).status).toBe(200);
  });

  // Threat model acceptance tests 1, 3 and 5.
  it("rejects a 65 KiB body", async () => {
    const { base } = await start();
    expect((await post(base, `"${"x".repeat(65 * 1024)}"`)).status).toBe(413);
  });

  it("never logs or replays what a caller sent", async () => {
    const { base, logs } = await start();
    const marker = "marker-7f3a91";
    await post(
      base,
      tool("validate_input", {
        schema: "research-register",
        input: { [marker]: marker },
      }),
      { "user-agent": marker, "x-forwarded-for": marker },
    );
    await post(base, tool(marker));
    await post(base, rpc(marker));
    await fetch(`${base}/${marker}?q=${marker}`);
    const next = await post(base, tool("search_docs", { query: "attach" }));
    await expect(next.text()).resolves.not.toContain(marker);
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(logs.length).toBeGreaterThanOrEqual(5);
    expect(JSON.stringify(logs)).not.toContain(marker);
    expect(logs[0]).toMatchObject({
      route: "mcp",
      status: 200,
      method: "tools/call",
      tool: "validate_input",
    });
  });

  it("fails at startup on a bad setting", () => {
    expect(() => loadConfig({ LIMIT_CONCURRENT: "lots" })).toThrow(
      /LIMIT_CONCURRENT/,
    );
    expect(loadConfig({}).trustedProxyHops).toBe(0);
  });
});

// Threat model acceptance test 2, against the built service.
describe("built service", () => {
  it("opens no outbound connection while serving tool calls", async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), "priozar-service-"));
    cleanup.push(() => rm(directory, { recursive: true, force: true }));
    const guard = path.join(directory, "guard.mjs");
    await writeFile(
      guard,
      `import net from "node:net";
net.Socket.prototype.connect = function () {
  process.stdout.write("OUTBOUND\\n");
  throw new Error("outbound connections are forbidden");
};
`,
    );
    const child = spawn(
      process.execPath,
      [
        "--import",
        pathToFileURL(guard).href,
        fileURLToPath(new URL("../dist/main.js", import.meta.url)),
      ],
      { env: { ...process.env, PORT: "0" } },
    );
    cleanup.push(() => child.kill());
    let output = "";
    const port = await new Promise<number>((resolve, reject) => {
      child.stdout.on("data", (chunk: Buffer) => {
        output += chunk.toString();
        const match = /"port":(\d+)/.exec(output);
        if (match) resolve(Number(match[1]));
      });
      child.on("exit", () => reject(new Error(`Service exited: ${output}`)));
    });
    const base = `http://127.0.0.1:${port}`;
    for (const body of [
      tool("get_doctrine", { name: "planning" }),
      tool("search_docs", { query: "http://example.com/" }),
      tool("validate_input", {
        schema: "research-register",
        input: { $ref: "http://example.com/schema.json" },
      }),
      tool("generate_agent_instructions", { agent: "claude" }),
    ]) {
      expect((await post(base, body)).status).toBe(200);
    }
    expect(output).not.toContain("OUTBOUND");
  }, 60_000);
});
