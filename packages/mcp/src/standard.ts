import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import {
  createContentResources,
  createContentTools,
  loadContentBundle,
  type ContentBundle,
} from "./content.js";
import { createInputTools } from "./input-tools.js";
import { createLocalTools, type LocalToolOptions } from "./local-tools.js";
import { createPriozarMcpServer } from "./server.js";
import type { ToolDefinition } from "./tools.js";

/** The tools and resources that depend only on the bundle. */
export function createStandardContent(bundle: ContentBundle) {
  return {
    resources: createContentResources(bundle),
    tools: [...createContentTools(bundle), ...createInputTools(bundle)],
  };
}

export type StandardContent = ReturnType<typeof createStandardContent>;

/**
 * The full Priozar server. Without `local` it is the anonymous server that the
 * hosted service exposes: content only, with no view of any project.
 */
export function createStandardServer(
  options: {
    local?: LocalToolOptions;
    bundle?: ContentBundle;
    projectTools?: readonly ToolDefinition[];
    version?: string;
    /** Built once by a caller that creates many servers. */
    content?: StandardContent;
  } = {},
): McpServer {
  const bundle = options.bundle ?? loadContentBundle();
  const content = options.content ?? createStandardContent(bundle);
  return createPriozarMcpServer({
    tier: options.local || options.projectTools ? "local" : "anonymous",
    bundleHash: bundle.hash,
    ...(options.version ? { version: options.version } : {}),
    resources: content.resources,
    tools: [
      ...content.tools,
      ...(options.local ? createLocalTools(options.local) : []),
      ...(options.projectTools ?? []),
    ],
  });
}

/** Names of every tool the anonymous server offers. */
export function anonymousToolNames(bundle: ContentBundle): string[] {
  return [
    "priozar_about",
    ...createStandardContent(bundle).tools.map((tool) => tool.name),
  ];
}
