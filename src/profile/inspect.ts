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
/** Folders whose manifests describe samples or output, not the project. */
const IGNORED = new Set([
  "node_modules",
  "vendor",
  "test",
  "tests",
  "__tests__",
  "fixtures",
  "__fixtures__",
  "examples",
  "example",
  "dist",
  "build",
]);

async function readManifest(file: string, found: Set<string>): Promise<void> {
  const keys = MANIFESTS[path.basename(file)];
  if (!keys) return;
  try {
    const manifest = JSON.parse(await readFile(file, "utf8")) as Record<
      string,
      Record<string, unknown> | undefined
    >;
    for (const key of keys) {
      for (const name of Object.keys(manifest[key] ?? {})) found.add(name);
    }
  } catch {
    // A missing or unreadable manifest declares nothing.
  }
}

/** Manifests Git tracks, or null outside Git. */
async function trackedManifests(root: string): Promise<string[] | null> {
  try {
    const { stdout } = await promisify(execFile)(
      "git",
      ["-C", root, "ls-files", "-z"],
      { maxBuffer: 64 * 1024 * 1024 },
    );
    return stdout.split("\0").filter((file) => {
      const parts = file.split("/");
      return (
        parts.at(-1)! in MANIFESTS &&
        !parts
          .slice(0, -1)
          .some((part) => part.startsWith(".") || IGNORED.has(part))
      );
    });
  } catch {
    return null;
  }
}

/**
 * In Git only tracked manifests count, plus the root ones so a new project is
 * judged before its first commit. Outside Git every folder is scanned.
 */
async function collectDependencies(root: string): Promise<Set<string>> {
  const found = new Set<string>();
  const tracked = await trackedManifests(root);
  if (tracked === null) {
    await collect(root, 0, found);
    return found;
  }
  for (const file of new Set([...Object.keys(MANIFESTS), ...tracked])) {
    await readManifest(path.join(root, file), found);
  }
  return found;
}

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
      const skipped = entry.name.startsWith(".") || IGNORED.has(entry.name);
      if (!skipped && depth < MAX_DEPTH) {
        await collect(full, depth + 1, found);
      }
      continue;
    }
    await readManifest(full, found);
  }
}

async function listBranches(root: string): Promise<Set<string> | null> {
  try {
    const { stdout } = await promisify(execFile)("git", [
      "-C",
      root,
      "for-each-ref",
      "--format=%(refname)",
      "refs/remotes/origin",
    ]);
    // Only branches on origin count: one that exists on this machine alone is
    // not shared, so a rule that names it is not met.
    const names = stdout
      .split("\n")
      .filter(Boolean)
      .map((ref) => ref.replace(/^refs\/remotes\/origin\//, ""))
      .filter((name) => name !== "HEAD");
    // No origin branches means there is nothing to judge against yet.
    return names.length > 0 ? new Set(names) : null;
  } catch {
    return null;
  }
}

export async function inspectProject(root: string): Promise<ProjectFacts> {
  const [branches, dependencies] = await Promise.all([
    listBranches(root),
    collectDependencies(root),
  ]);
  return { dependencies, branches };
}
