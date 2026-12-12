import { defineTool, type McpTier, type ToolDefinition } from "./tools.js";

export interface AboutContext {
  version: string;
  tier: McpTier;
  /** Hash of the content bundle, when the server has one. */
  bundleHash: string | null;
  toolNames: () => string[];
}

export function aboutTool(context: AboutContext): ToolDefinition {
  return defineTool({
    name: "priozar_about",
    title: "About this Priozar server",
    description:
      "Describe this read-only Priozar MCP server: version, tier, content hash and the tools it offers.",
    inputShape: {},
    run() {
      return JSON.stringify(
        {
          name: "priozar-mcp",
          version: context.version,
          tier: context.tier,
          readOnly: true,
          bundleHash: context.bundleHash,
          tools: context.toolNames(),
        },
        null,
        2,
      );
    },
  });
}
