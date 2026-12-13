import { AsyncLocalStorage } from "node:async_hooks";
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";

import {
  PACKAGE_VERSION,
  createStreamableHttpHandler,
  loadContentBundle,
  type McpCall,
} from "@cojacklabs/priozar-mcp";

import type { ServiceConfig } from "./config.js";
import { WindowLimiter } from "./limiter.js";

/** The only fields ever logged: no bodies, headers or addresses. */
export interface LogEntry {
  time: string;
  route: "mcp" | "health" | "other";
  status: number;
  durationMs: number;
  method: string | null;
  tool: string | null;
}

export interface AppOptions {
  config: ServiceConfig;
  log: (entry: LogEntry) => void;
  now?: () => number;
}

function send(
  response: ServerResponse,
  status: number,
  body: Record<string, unknown>,
  headers: Record<string, string> = {},
): void {
  response.writeHead(status, {
    "content-type": "application/json",
    ...headers,
  });
  response.end(JSON.stringify(body));
}

/** The caller's address as used for limits. It is never stored or logged. */
export function sourceOf(request: IncomingMessage, hops: number): string {
  const direct = request.socket.remoteAddress ?? "unknown";
  if (hops === 0) return direct;
  const header = request.headers["x-forwarded-for"];
  const chain = (Array.isArray(header) ? header.join(",") : (header ?? ""))
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  // Only the entries our own proxies appended can be trusted.
  return chain.at(-hops) ?? direct;
}

export function createApp(options: AppOptions): Server {
  const { config, log } = options;
  const { limits } = config;
  const now = options.now ?? Date.now;
  const bundle = loadContentBundle();
  const sources = new WindowLimiter(now);
  const totals = new WindowLimiter(now);
  const inFlight = new Map<string, number>();
  let active = 0;
  const current = new AsyncLocalStorage<{ call: McpCall | null }>();

  const mcp = createStreamableHttpHandler({
    bundle,
    allowedOrigins: config.allowedOrigins,
    admit(call) {
      const record = current.getStore();
      if (record) record.call = call;
      return (
        call.tool === null ||
        totals.take(`tool:${call.tool}`, limits.perToolPerMinute)
      );
    },
  });

  async function route(
    request: IncomingMessage,
    response: ServerResponse,
    name: LogEntry["route"],
  ): Promise<void> {
    if (name === "health") {
      return send(response, 200, {
        status: "ok",
        version: PACKAGE_VERSION,
        bundleHash: bundle.hash,
      });
    }
    if (name === "other") {
      return send(response, 404, { error: "Not found. MCP is at /mcp." });
    }

    const source = sourceOf(request, config.trustedProxyHops);
    const held = inFlight.get(source) ?? 0;
    if (active >= limits.concurrent || held >= limits.concurrentPerSource) {
      return send(
        response,
        503,
        { error: "Busy. Try again shortly." },
        { "retry-after": "5" },
      );
    }
    if (
      !sources.take(source, limits.perSourcePerMinute) ||
      !totals.take("all", limits.globalPerMinute)
    ) {
      return send(
        response,
        429,
        { error: "Too many requests. Try again shortly." },
        { "retry-after": "60" },
      );
    }

    active += 1;
    inFlight.set(source, held + 1);
    response.once("close", () => {
      active -= 1;
      const remaining = (inFlight.get(source) ?? 1) - 1;
      if (remaining <= 0) inFlight.delete(source);
      else inFlight.set(source, remaining);
    });
    await mcp(request, response);
  }

  const server = createServer(
    // Checked often so a slow upload is cut off close to the deadline.
    { connectionsCheckingInterval: 500 },
    (request, response) => {
      const started = now();
      const path = (request.url ?? "").split("?")[0];
      const name: LogEntry["route"] =
        path === "/mcp" ? "mcp" : path === "/healthz" ? "health" : "other";
      const record: { call: McpCall | null } = { call: null };

      response.setHeader("x-content-type-options", "nosniff");
      response.setHeader("cache-control", "no-store");
      response.setHeader(
        "strict-transport-security",
        "max-age=31536000; includeSubDomains",
      );
      // Bounds the wait for an answer. Synchronous tool work cannot be
      // interrupted; it is bounded by the input size limits instead.
      const timer = setTimeout(() => {
        if (!response.headersSent) {
          send(response, 503, { error: "Request timed out." });
        }
        request.destroy();
      }, limits.requestTimeoutMs);
      response.once("close", () => {
        clearTimeout(timer);
        log({
          time: new Date(started).toISOString(),
          route: name,
          status: response.statusCode,
          durationMs: Math.max(0, now() - started),
          method: record.call?.method ?? null,
          tool: record.call?.tool ?? null,
        });
      });

      void current.run(record, () =>
        route(request, response, name).catch(() => {
          if (!response.headersSent) {
            send(response, 500, { error: "Internal error." });
          }
        }),
      );
    },
  );
  server.requestTimeout = limits.requestTimeoutMs;
  server.headersTimeout = limits.requestTimeoutMs;
  return server;
}
