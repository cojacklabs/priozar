import { execFile } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

export interface ProjectFacts {
  dependencies: Set<string>;
  /** Null when branches cannot be listed, such as outside Git. */
  branches: Set<string> | null;
}

const MANIFESTS: Record<string, readonly string[]> = {
  "package.json": [
    "dependencies",
    "devDependencies",
    "optionalDependencies",
    "peerDependencies",
  ],
  "composer.json": ["require", "require-dev"],
};
const MAX_DEPTH = 6;

async function collect(
  directory: string,
  depth: number,
  found: Set<string>,
): Promise<void> {
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    () => [],
  );
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      const skipped =
        entry.name.startsWith(".") ||
        entry.name === "node_modules" ||
        entry.name === "vendor";
      if (!skipped && depth < MAX_DEPTH) {
        await collect(full, depth + 1, found);
      }
      continue;
    }
    const keys = MANIFESTS[entry.name];
    if (!keys) continue;
    try {
      const manifest = JSON.parse(await readFile(full, "utf8")) as Record<
        string,
        Record<string, unknown> | undefined
      >;
      for (const key of keys) {
        for (const name of Object.keys(manifest[key] ?? {})) found.add(name);
      }
    } catch {
      // An unreadable manifest declares nothing.
    }
  }
}

async function listBranches(root: string): Promise<Set<string> | null> {
  try {
    const { stdout } = await promisify(execFile)("git", [
      "-C",
      root,
      "for-each-ref",
      "--format=%(refname)",
      "refs/heads",
      "refs/remotes/origin",
    ]);
    const names = stdout
      .split("\n")
      .filter(Boolean)
      .map((ref) => ref.replace(/^refs\/(heads|remotes\/origin)\//, ""));
    // A repository with no commits has no branches to judge yet.
    return names.length > 0 ? new Set(names) : null;
  } catch {
    return null;
  }
}

export async function inspectProject(root: string): Promise<ProjectFacts> {
  const dependencies = new Set<string>();
  const [branches] = await Promise.all([
    listBranches(root),
    collect(root, 0, dependencies),
  ]);
  return { dependencies, branches };
}
