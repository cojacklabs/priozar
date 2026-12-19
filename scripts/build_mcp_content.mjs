#!/usr/bin/env node
/**
 * Writes packages/mcp/content/bundle.json from the CLI sources and docs.
 * With --check, exits 1 when the committed bundle is out of date.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import prettier from "prettier";
import { build } from "tsup";

const root = path.resolve(import.meta.dirname, "..");
const output = path.join(root, "packages/mcp/content/bundle.json");
const workDirectory = path.join(
  root,
  `node_modules/.cache/priozar-mcp-content-${process.pid}`,
);

await build({
  config: false,
  entry: { entry: path.join(root, "scripts/mcp_content_entry.ts") },
  outDir: workDirectory,
  format: ["esm"],
  outExtension: () => ({ js: ".mjs" }),
  silent: true,
  dts: false,
  splitting: false,
});
const { buildContent } = await import(
  pathToFileURL(path.join(workDirectory, "entry.mjs")).href
);
await rm(workDirectory, { recursive: true, force: true });

const read = (file) => readFile(path.join(root, file), "utf8");
const content = await buildContent({
  cliReference: await read("docs/PRIOZAR_CLI_REFERENCE.md"),
  setupGuide: await read("docs/PRIOZAR_AGENT_SETUP_GUIDE.md"),
  changelog: await read("CHANGELOG.md"),
});
const hash = createHash("sha256").update(JSON.stringify(content)).digest("hex");
const serialized = await prettier.format(JSON.stringify({ hash, ...content }), {
  parser: "json",
});

if (process.argv.includes("--check")) {
  const committed = await readFile(output, "utf8").catch(() => "");
  if (committed !== serialized) {
    process.stderr.write(
      "packages/mcp/content/bundle.json is out of date. Run: node scripts/build_mcp_content.mjs\n",
    );
    process.exit(1);
  }
} else {
  await mkdir(path.dirname(output), { recursive: true });
  await writeFile(output, serialized, "utf8");
  process.stdout.write(`Wrote ${path.relative(root, output)} (${hash})\n`);
}
