import type { IncomingMessage, ServerResponse } from "node:http";

import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";

import { loadContentBundle, type ContentBundle } from "./content.js";
import { createStandardContent, createStandardServer } from "./standard.js";

export const DEFAULT_MAX_BODY_BYTES = 64 * 1024;

export interface HttpHandlerOptions {
  /**
   * Browser origins allowed to call the server, or "any". Requests without an
   * Origin header (server-side clients) are always accepted. The MCP
   * specification requires checking Origin, so the deployment must choose.
   */
  allowedOrigins: readonly string[] | "any";
  maxBodyBytes?: number;
  bundle?: ContentBundle;
  /**
   * Called for every well-formed request before it is served. Return false to
   * answer 429. The value holds only names this server defines, never
   * arguments or other client text, so it is safe to log.
   */
  admit?: (call: McpCall) => boolean;
}

export interface McpCall {
  /** A known MCP method, or "other". */
  method: string;
  /** For tools/call: a tool this server offers, or "unknown". */
  tool: string | null;
}

const METHODS = new Set([
  "initialize",
  "notifications/initialized",
  "ping",
  "tools/list",
  "tools/call",
  "resources/list",
  "resources/read",
  "resources/templates/list",
  "prompts/list",
]);

function reject(
  response: ServerResponse,
  status: number,
  message: string,
  headers: Record<string, string> = {},
): void {
  response.writeHead(status, {
    "content-type": "application/json",
    ...headers,
  });
  response.end(
    JSON.stringify({
      jsonrpc: "2.0",
      error: { code: -32_000, message },
      id: null,
    }),
  );
}

/** Reads at most `limit` bytes; the rest is discarded, never buffered. */
function readBody(
  request: IncomingMessage,
  limit: number,
): Promise<string | null> {
  return new Promise((resolve, fail) => {
    let size = 0;
    let chunks: Buffer[] = [];
    request.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > limit) chunks = [];
      else chunks.push(chunk);
    });
    request.on("end", () =>
      resolve(size > limit ? null : Buffer.concat(chunks).toString("utf8")),
    );
    request.on("error", fail);
  });
}

/** Reduces a request body to names that are safe to count and log. */
function describeCall(body: unknown, tools: ReadonlySet<string>): McpCall {
  const request = (body ?? {}) as {
    method?: unknown;
    params?: { name?: unknown };
  };
  const method =
    typeof request.method === "string" && METHODS.has(request.method)
      ? request.method
      : "other";
  if (method !== "tools/call") return { method, tool: null };
  const name = request.params?.name;
  return {
    method,
    tool: typeof name === "string" && tools.has(name) ? name : "unknown",
  };
}

/**
 * A stateless Streamable HTTP handler for the anonymous server. Each request
 * gets a fresh server and transport, so nothing is shared between callers. It
 * can only serve content tools: there is no way to give it a project.
 *
 * Rate limiting, timeouts and logging belong to the service that mounts it.
 */
export function createStreamableHttpHandler(options: HttpHandlerOptions) {
  const bundle = options.bundle ?? loadContentBundle();
  const limit = options.maxBodyBytes ?? DEFAULT_MAX_BODY_BYTES;
  // Compiling the schemas is slow, so it happens once, not per request.
  const content = createStandardContent(bundle);
  const tools = new Set([
    "priozar_about",
    ...content.tools.map((tool) => tool.name),
  ]);

  return async function handle(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> {
    const origin = request.headers.origin;
    if (
      origin !== undefined &&
      options.allowedOrigins !== "any" &&
      !options.allowedOrigins.includes(origin)
    ) {
      return reject(response, 403, "Origin not allowed.");
    }
    // No sessions, so there is no stream to open or session to delete.
    if (request.method !== "POST") {
      return reject(response, 405, "Method not allowed.", { allow: "POST" });
    }

    const text = await readBody(request, limit);
    if (text === null) {
      return reject(response, 413, `Request body exceeds ${limit} bytes.`);
    }
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      return reject(response, 400, "Request body is not valid JSON.");
    }
    // A batch would let one request carry hundreds of calls past a rate limit.
    if (Array.isArray(body)) {
      return reject(response, 400, "Batched requests are not accepted.");
    }

    if (options.admit && !options.admit(describeCall(body, tools))) {
      return reject(response, 429, "Too many requests. Try again shortly.", {
        "retry-after": "60",
      });
    }

    const server = createStandardServer({ bundle, content });
    const transport = new StreamableHTTPServerTransport({
      // Omitting sessionIdGenerator is what makes the transport stateless.
      enableJsonResponse: true,
    });
    response.on("close", () => {
      void transport.close();
      void server.close();
    });
    try {
      await server.connect(transport);
      await transport.handleRequest(request, response, body);
    } catch {
      // Never echo internal errors to an anonymous caller.
      if (!response.headersSent) reject(response, 500, "Internal error.");
    }
  };
}
