import { readFileSync } from "node:fs";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { aboutTool } from "./about.js";
import {
  LOCAL_SERVER_INSTRUCTIONS,
  SERVER_INSTRUCTIONS,
} from "./instructions.js";
import type { McpTier, ResourceDefinition, ToolDefinition } from "./tools.js";

// Read, not written here, so a release bump reaches the server by itself.
export const PACKAGE_VERSION: string = (
  JSON.parse(
    readFileSync(new URL("../package.json", import.meta.url), "utf8"),
  ) as { version: string }
).version;

export interface PriozarMcpServerOptions {
  tier: McpTier;
  tools?: readonly ToolDefinition[];
  resources?: readonly ResourceDefinition[];
  version?: string;
  bundleHash?: string | null;
}

/**
 * Builds a transport-neutral MCP server. The caller connects a transport
 * (stdio, or a stateless Streamable HTTP request handler). The hosted service
 * must offer only read-only tools and enforce request limits.
 */
export function createPriozarMcpServer(
  options: PriozarMcpServerOptions,
): McpServer {
  const version = options.version ?? PACKAGE_VERSION;
  const tools: ToolDefinition[] = [...(options.tools ?? [])];
  const readOnly = tools.every((tool) => !tool.writes);
  const about = aboutTool({
    readOnly,
    version,
    tier: options.tier,
    bundleHash: options.bundleHash ?? null,
    toolNames: () => [about.name, ...tools.map((tool) => tool.name)].sort(),
  });
  const all = [about, ...tools];
  const names = new Set<string>();
  for (const tool of all) {
    if (names.has(tool.name)) {
      throw new Error(`Duplicate MCP tool name: ${tool.name}`);
    }
    names.add(tool.name);
  }

  const server = new McpServer(
    { name: "priozar-mcp", version },
    {
      instructions: readOnly ? SERVER_INSTRUCTIONS : LOCAL_SERVER_INSTRUCTIONS,
    },
  );
  for (const tool of all) {
    server.registerTool(
      tool.name,
      {
        title: tool.title,
        description: tool.description,
        inputSchema: z.object(tool.inputShape).strict(),
        annotations: {
          readOnlyHint: !tool.writes,
          destructiveHint: false,
          idempotentHint: !tool.writes,
          openWorldHint: false,
        },
      },
      async (input: Record<string, unknown>) => {
        try {
          return { content: [{ type: "text", text: await tool.run(input) }] };
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Tool failed.";
          return { isError: true, content: [{ type: "text", text: message }] };
        }
      },
    );
  }
  for (const resource of options.resources ?? []) {
    server.registerResource(
      resource.name,
      resource.uri,
      { title: resource.title, mimeType: resource.mimeType },
      (uri) => ({
        contents: [
          { uri: uri.href, mimeType: resource.mimeType, text: resource.text },
        ],
      }),
    );
  }
  return server;
}
