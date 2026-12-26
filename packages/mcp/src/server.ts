import manifest from "../package.json" with { type: "json" };

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";

import { aboutTool } from "./about.js";
import {
  LOCAL_SERVER_INSTRUCTIONS,
  SERVER_INSTRUCTIONS,
} from "./instructions.js";
import type { McpTier, ResourceDefinition, ToolDefinition } from "./tools.js";

// Bundled at build time so a later manifest edit cannot relabel compiled code.
export const PACKAGE_VERSION: string = manifest.version;

export interface PriozarMcpServerOptions {
  tier: McpTier;
  tools?: readonly ToolDefinition[];
  resources?: readonly ResourceDefinition[];
  version?: string;
  bundleHash?: string | null;
}

/**
 * Builds a transport-neutral MCP server. The caller connects a transport
 * (stdio, or a stateless Streamable HTTP request handler). Anyone who is not
 * signed in must be offered only read-only tools, and requests must be limited.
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
