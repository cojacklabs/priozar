#!/usr/bin/env node
import { stat } from "node:fs/promises";
import path from "node:path";

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { PACKAGE_VERSION } from "./server.js";
import { createStandardServer } from "./standard.js";

const USAGE = `Usage: priozar-mcp [--project <directory>]

Runs the read-only Priozar MCP server over stdio. Project tools report on
<directory>, or the current directory when it is omitted.`;

// stdout carries the protocol, so every human message goes to stderr.
function fail(message: string): never {
  process.stderr.write(`${message}\n`);
  process.exit(1);
}

const args = process.argv.slice(2);
if (args[0] === "--version") {
  process.stderr.write(`${PACKAGE_VERSION}\n`);
  process.exit(0);
}
if (args[0] === "--help" || args[0] === "-h") {
  process.stderr.write(`${USAGE}\n`);
  process.exit(0);
}
if (args.length > 0 && (args[0] !== "--project" || args.length !== 2)) {
  fail(USAGE);
}
const projectDirectory = path.resolve(args[1] ?? process.cwd());
const info = await stat(projectDirectory).catch(() => null);
if (!info?.isDirectory()) fail(`Not a directory: ${projectDirectory}`);

await createStandardServer({ local: { projectDirectory } }).connect(
  new StdioServerTransport(),
);
