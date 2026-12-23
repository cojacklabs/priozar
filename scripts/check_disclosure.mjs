// Fails when something that does not belong in the public repository appears in
// it, or in what gets published from it. Rules describe what is public, so this
// file never has to name anything private. Findings report the file and the
// rule, never the matched text.
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PUBLIC_REPOSITORIES = new Set(["priozar"]);

const PATH_RULES = [
  ["project state directory", /^\.priozar\//],
  [
    "internal document directory",
    /^(?:dev|archive|engineering|planning|docs\/(?:dev|planning|superpowers))\//,
  ],
  [
    "internal document name",
    /_IMPLEMENTATION_HANDOFF|DISCLOSURE_INVENTORY|migration-inventory|SANITIZE_REVIEW/i,
  ],
  ["environment file", /(?:^|\/)\.env(?!\.example$)(?:\.[^/]*)?$/],
  ["key or database file", /\.(?:pem|p12|dump|sqlite3?|db)$/i],
];

const MARKER = /never publish this (?:file|document)|priozar[:]confidential/i;
const REPOSITORY = /(?:github\.com[/:]|github:)cojacklabs\/([A-Za-z0-9_.-]+)/gi;
const SOURCE = /\.[cm]?[jt]sx?$/;
const IMPORT =
  /(?:\bfrom\s+|\bimport\s*\(?\s*|\brequire\s*\(\s*)["']([^"'\n]+)["']/g;
const DEPENDENCY_SECTIONS = [
  "dependencies",
  "devDependencies",
  "optionalDependencies",
  "peerDependencies",
];

const outside = (file, target) =>
  path.posix.isAbsolute(target) ||
  path.posix
    .normalize(path.posix.join(path.posix.dirname(file), target))
    .startsWith("..");

/**
 * @param {{ path: string, content: string }[]} files repository-relative files
 * @param {Set<string>} workspaceNames package names this repository provides
 */
export function findDisclosures(files, workspaceNames) {
  const findings = [];
  const unknownScoped = (specifier) =>
    specifier.startsWith("@cojacklabs/") &&
    !workspaceNames.has(specifier.split("/").slice(0, 2).join("/"));
  for (const { path: file, content } of files) {
    const report = (rule) => findings.push(`${file}: ${rule}`);
    for (const [rule, pattern] of PATH_RULES)
      if (pattern.test(file)) report(rule);
    if (MARKER.test(content)) report("confidentiality marker");
    for (const [, name] of content.matchAll(REPOSITORY)) {
      const repository = name.replace(/\.git$|\.+$/g, "").toLowerCase();
      if (!PUBLIC_REPOSITORIES.has(repository)) {
        report("link to a repository that is not public");
        break;
      }
    }
    if (path.posix.basename(file) === "package.json") {
      let manifest;
      try {
        manifest = JSON.parse(content);
      } catch {
        report("unreadable package manifest");
        continue;
      }
      for (const section of DEPENDENCY_SECTIONS)
        for (const [name, spec] of Object.entries(manifest[section] ?? {})) {
          if (unknownScoped(name))
            report("dependency on a package this repository does not provide");
          const local = /^(?:file|link):(.*)$/.exec(spec);
          if (
            (local && outside(file, local[1])) ||
            /^(?:git[+:]|github:|ssh:|https?:)/.test(spec)
          )
            report("dependency from outside the registry and repository");
        }
    } else if (SOURCE.test(file)) {
      for (const [, specifier] of content.matchAll(IMPORT)) {
        if (unknownScoped(specifier))
          report("import of a package this repository does not provide");
        if (specifier.startsWith(".") && outside(file, specifier))
          report("import from outside the repository");
      }
    }
  }
  return [...new Set(findings)].sort();
}

const root = fileURLToPath(new URL("..", import.meta.url));
const read = (file) => ({
  path: file,
  content: readFileSync(path.join(root, file), "utf8"),
});

export function trackedFiles() {
  return execFileSync("git", ["ls-files", "-z"], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter((file) => file && existsSync(path.join(root, file)))
    .map(read);
}

export function workspaceNames(files) {
  return new Set(
    files
      .filter(({ path: file }) =>
        /^(?:(?:apps|packages)\/[^/]+\/)?package\.json$/.test(file),
      )
      .map(({ content }) => JSON.parse(content).name),
  );
}

/** What the five public packages and the website would ship. Needs a build. */
function builtFiles() {
  const files = [];
  for (const directory of [
    ".",
    "packages/protocol",
    "packages/core",
    "packages/sdk",
    "packages/mcp",
  ]) {
    const [packed] = JSON.parse(
      execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
        cwd: path.join(root, directory),
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
        shell: process.platform === "win32",
      }),
    );
    if (!packed.files.some((file) => file.path.startsWith("dist/")))
      throw new Error(`${directory}: nothing built to inspect`);
    // Rules are written for repository paths; packed paths are package-relative.
    for (const file of packed.files) {
      const full = path.posix.join(directory, file.path);
      files.push(read(full));
    }
  }
  const site = "apps/website/dist";
  if (existsSync(path.join(root, site)))
    for (const entry of readdirSync(path.join(root, site), {
      recursive: true,
      withFileTypes: true,
    }))
      if (entry.isFile())
        files.push(
          read(
            path
              .relative(root, path.join(entry.parentPath, entry.name))
              .split(path.sep)
              .join("/"),
          ),
        );
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tracked = trackedFiles();
  const built = process.argv.includes("--built");
  const files = built ? builtFiles() : tracked;
  const findings = findDisclosures(files, workspaceNames(tracked));
  const scope = built ? "packaged and built files" : "tracked files";
  if (findings.length > 0) {
    console.error(`Public disclosure check failed (${scope}):`);
    for (const finding of findings) console.error(`- ${finding}`);
    process.exitCode = 1;
  } else {
    console.log(
      `Public disclosure check passed (${files.length} ${scope} inspected).`,
    );
  }
}
