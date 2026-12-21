import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { PACKAGE_VERSION } from "../../packages/mcp/src/server.js";
import { anonymousToolNames } from "../../packages/mcp/src/standard.js";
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
  const server = projectServer(projectDirectory, options.main);
  await server.connect(new StdioServerTransport());
  return EXIT_CODE.success;
}

function projectServer(projectDirectory: string, main: CliMain) {
  return createStandardServer({
    bundle: bundle as unknown as ContentBundle,
    version: PACKAGE_VERSION,
    projectTools: createProjectTools(projectDirectory, main),
  });
}

// These values are part of dist/mcp.js, independent of the calling CLI.
export const mcpBuild = { version: PACKAGE_VERSION, bundleHash: bundle.hash };

export function registeredNames(directory: string, main: CliMain) {
  return [
    ...anonymousToolNames(bundle as unknown as ContentBundle),
    ...createProjectTools(directory, main).map((t) => t.name),
  ];
}

/** Exercise discovery over a private transport. Never invoke project tools. */
export async function inspectServer(directory: string, main: CliMain) {
  const server = projectServer(directory, main);
  const client = new Client({
    name: "priozar-doctor",
    version: PACKAGE_VERSION,
  });
  const [local, remote] = InMemoryTransport.createLinkedPair();
  try {
    await Promise.all([server.connect(remote), client.connect(local)]);
    const { tools, nextCursor } = await client.listTools();
    const reply = await client.callTool({
      name: "priozar_about",
      arguments: {},
    });
    const first = Array.isArray(reply.content) ? reply.content[0] : undefined;
    if (nextCursor || reply.isError || first?.type !== "text")
      throw new Error("Incomplete discovery.");
    const about = JSON.parse(first.text);
    if (
      about.tier !== "local" ||
      about.readOnly !== false ||
      about.version !== PACKAGE_VERSION ||
      about.bundleHash !== bundle.hash ||
      client.getServerVersion()?.version !== PACKAGE_VERSION
    )
      throw new Error("Inconsistent MCP identity.");
    return {
      advertised: about.tools as string[],
      discovered: tools.map((tool) => tool.name),
    };
  } finally {
    await Promise.all([client.close(), server.close()]);
  }
}
