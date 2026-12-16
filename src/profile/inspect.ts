import { execFile } from "node:child_process";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

export interface ProjectFacts {
  dependencies: Set<string>;
  /**
   * Manifests of stacks that Priozar cannot read, such as `requirements.txt`.
   * A dependency rule cannot be judged "not met" while one exists.
   */
  unreadable: string[];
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
/** Dependency manifests of other stacks. They are detected, not parsed. */
const UNREADABLE_MANIFESTS = new Set([
  "pyproject.toml",
  "requirements.txt",
  "Pipfile",
  "go.mod",
  "Cargo.toml",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "Gemfile",
  "mix.exs",
  "pubspec.yaml",
  "Package.swift",
  "Podfile",
  "deno.json",
  "deno.jsonc",
]);
const UNREADABLE_EXTENSIONS = [".csproj", ".fsproj", ".vbproj", ".sln"];
const MAX_DEPTH = 6;

function isUnreadableManifest(name: string): boolean {
  return (
    UNREADABLE_MANIFESTS.has(name) ||
    UNREADABLE_EXTENSIONS.some((extension) => name.endsWith(extension))
  );
}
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

/** Manifests and other-stack manifests that Git tracks, or null outside Git. */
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
        (parts.at(-1)! in MANIFESTS || isUnreadableManifest(parts.at(-1)!)) &&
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
async function collectDependencies(
  root: string,
): Promise<{ dependencies: Set<string>; unreadable: string[] }> {
  const found = new Set<string>();
  const unreadable = new Set<string>();
  const tracked = await trackedManifests(root);
  if (tracked === null) {
    await collect(root, 0, found, unreadable, "");
    return { dependencies: found, unreadable: [...unreadable].sort() };
  }
  const rootEntries = await readdir(root, { withFileTypes: true }).catch(
    () => [],
  );
  const rootFiles = rootEntries
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name);
  for (const file of new Set([...Object.keys(MANIFESTS), ...tracked])) {
    await readManifest(path.join(root, file), found);
  }
  for (const file of new Set([...rootFiles, ...tracked])) {
    if (isUnreadableManifest(path.basename(file))) unreadable.add(file);
  }
  return { dependencies: found, unreadable: [...unreadable].sort() };
}

async function collect(
  directory: string,
  depth: number,
  found: Set<string>,
  unreadable: Set<string>,
  relative: string,
): Promise<void> {
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    () => [],
  );
  for (const entry of entries) {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      const skipped = entry.name.startsWith(".") || IGNORED.has(entry.name);
      if (!skipped && depth < MAX_DEPTH) {
        await collect(
          full,
          depth + 1,
          found,
          unreadable,
          path.posix.join(relative, entry.name),
        );
      }
      continue;
    }
    if (isUnreadableManifest(entry.name)) {
      unreadable.add(path.posix.join(relative, entry.name));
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
  const [branches, { dependencies, unreadable }] = await Promise.all([
    listBranches(root),
    collectDependencies(root),
  ]);
  return { dependencies, unreadable, branches };
}
