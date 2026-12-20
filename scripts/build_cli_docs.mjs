#!/usr/bin/env node
/**
 * Writes docs/cli/ (one Markdown page per command) from the CLI help registry.
 * With --check, exits 1 when a committed page is missing, stale or extra.
 */
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import prettier from "prettier";
import { build } from "tsup";

const root = path.resolve(import.meta.dirname, "..");
const directory = path.join(root, "docs/cli");
const workDirectory = path.join(
  root,
  `node_modules/.cache/priozar-cli-docs-${process.pid}`,
);

await build({
  config: false,
  entry: { entry: path.join(root, "scripts/cli_docs_entry.ts") },
  outDir: workDirectory,
  format: ["esm"],
  outExtension: () => ({ js: ".mjs" }),
  silent: true,
  dts: false,
  splitting: false,
});
const { commandDocs } = await import(
  pathToFileURL(path.join(workDirectory, "entry.mjs")).href
);
await rm(workDirectory, { recursive: true, force: true });

const pages = [];
for (const { file, content } of commandDocs()) {
  pages.push({
    file,
    content: await prettier.format(content, { parser: "markdown" }),
  });
}

const existing = await readdir(directory).catch(() => []);
const wanted = new Set(pages.map((page) => page.file));
const problems = [];
for (const page of pages) {
  const committed = await readFile(
    path.join(directory, page.file),
    "utf8",
  ).catch(() => undefined);
  if (committed !== page.content) problems.push(`${page.file} is out of date`);
}
for (const file of existing) {
  if (file.endsWith(".md") && !wanted.has(file))
    problems.push(`${file} is extra`);
}

if (process.argv.includes("--check")) {
  if (problems.length > 0) {
    console.error(
      `docs/cli is out of date: ${problems.join(", ")}.\nRun: node scripts/build_cli_docs.mjs`,
    );
    process.exit(1);
  }
  console.log("docs/cli is up to date.");
} else {
  await mkdir(directory, { recursive: true });
  for (const file of existing) {
    if (file.endsWith(".md") && !wanted.has(file)) {
      await rm(path.join(directory, file));
    }
  }
  for (const page of pages) {
    await writeFile(path.join(directory, page.file), page.content);
  }
  console.log(`Wrote ${pages.length} pages to docs/cli.`);
}
