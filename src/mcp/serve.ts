import { stat } from "node:fs/promises";

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import bundle from "../../packages/mcp/content/bundle.json" with { type: "json" };
import type { ContentBundle } from "../../packages/mcp/src/content.js";
import { createStandardServer } from "../../packages/mcp/src/standard.js";
import { EXIT_CODE, type ExitCode } from "../core/errors.js";
import type { LogWriter } from "../core/logger.js";
import type { CliMain } from "./run.js";
import { createProjectTools } from "./tools.js";

export interface McpCommandOptions {
  args: readonly string[];
  output: LogWriter;
  projectDirectory: string;
  version: string;
  main: CliMain;
}

/** Serves the project over stdio. stdout carries only the protocol. */
export async function serveMcp(options: McpCommandOptions): Promise<ExitCode> {
  const { projectDirectory, output } = options;
  if (options.args.length > 0) {
    output.stderr("Usage: priozar mcp [--project <directory>]");
    return EXIT_CODE.usage;
  }
  const info = await stat(projectDirectory).catch(() => null);
  if (!info?.isDirectory()) {
    output.stderr(`Not a directory: ${projectDirectory}`);
    return EXIT_CODE.usage;
  }
  const server = createStandardServer({
    bundle: bundle as unknown as ContentBundle,
    version: options.version,
    projectTools: createProjectTools(projectDirectory, options.main),
  });
  await server.connect(new StdioServerTransport());
  return EXIT_CODE.success;
}
