import type { ZodRawShape } from "zod";

/** Which deployment a server is built for. Hosted servers never see a project. */
export type McpTier = "anonymous" | "local";

/**
 * A tool is read-only unless it declares `writes`. Only the local server has
 * writing tools (see docs/planning/0.26/LOCAL_MCP_DESIGN.md).
 */
export interface ToolDefinition<Shape extends ZodRawShape = ZodRawShape> {
  name: string;
  title: string;
  description: string;
  inputShape: Shape;
  writes?: boolean;
  run(input: Record<string, unknown>): string | Promise<string>;
}

export function defineTool<Shape extends ZodRawShape>(
  definition: ToolDefinition<Shape>,
): ToolDefinition<Shape> {
  if (!/^[a-z][a-z0-9_]*$/.test(definition.name)) {
    throw new Error(`Invalid MCP tool name: ${definition.name}`);
  }
  return definition;
}

/** A static document also offered as an MCP resource. */
export interface ResourceDefinition {
  name: string;
  uri: string;
  title: string;
  mimeType: "text/markdown" | "application/schema+json";
  text: string;
}
