import { access, readFile, readdir } from "node:fs/promises";
import path from "node:path";

/**
 * Public documentation consistency check. It reads only files that ship in the
 * public repository: the guides the website publishes, the generated command
 * pages and the documentation index. It fails when a required guide is missing
 * or when a relative Markdown link points at a file that does not exist.
 */
const root = process.cwd();

const REQUIRED = [
  "LICENSE",
  "README.md",
  "docs/README.md",
  "docs/QUICKSTART.md",
  "docs/PRIOZAR_AGENT_SETUP_GUIDE.md",
  "docs/PRIOZAR_CLI_REFERENCE.md",
  "docs/cli/README.md",
];

const exists = (file) =>
  access(path.join(root, file)).then(
    () => true,
    () => false,
  );

const cliPages = (await readdir(path.join(root, "docs/cli")))
  .filter((name) => name.endsWith(".md"))
  .map((name) => `docs/cli/${name}`);

const GUIDES = [
  "README.md",
  "docs/README.md",
  "docs/QUICKSTART.md",
  "docs/PRIOZAR_AGENT_SETUP_GUIDE.md",
  "docs/PRIOZAR_CLI_REFERENCE.md",
  ...cliPages,
];

/** Paths that are internal and are moving to a private repository. */
const INTERNAL = [
  "dev/",
  "docs/dev/",
  "docs/planning/",
  "docs/superpowers/",
  ".priozar/",
];
const isInternal = (resolved) =>
  INTERNAL.some((prefix) => resolved.replaceAll("\\", "/").startsWith(prefix));

/** Package and tooling READMEs may not name an internal path, linked or not. */
const PACKAGE_READMES = [".changeset/README.md"];
for (const group of ["apps", "packages"]) {
  for (const name of await readdir(path.join(root, group))) {
    const file = `${group}/${name}/README.md`;
    if (await exists(file)) PACKAGE_READMES.push(file);
  }
}

const problems = [];
for (const file of PACKAGE_READMES) {
  const text = await readFile(path.join(root, file), "utf8");
  for (const prefix of ["docs/dev/", "docs/planning/", "docs/superpowers/"]) {
    if (text.includes(prefix)) {
      problems.push(`${file}: names an internal path: ${prefix}`);
    }
  }
}
for (const file of REQUIRED) {
  if (!(await exists(file))) problems.push(`Missing required file: ${file}`);
}

const LINK = /\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
for (const file of GUIDES) {
  if (!(await exists(file))) continue;
  const text = (await readFile(path.join(root, file), "utf8")).replace(
    /```[\s\S]*?```/g,
    "",
  );
  for (const match of text.matchAll(LINK)) {
    const target = match[1];
    if (/^([a-z][a-z0-9+.-]*:|#|\/)/i.test(target)) continue;
    const relative = decodeURIComponent(target.split("#")[0] ?? "");
    if (!relative) continue;
    const resolved = path.normalize(path.join(path.dirname(file), relative));
    if (isInternal(resolved)) {
      problems.push(`${file}: links to an internal path: ${target}`);
    } else if (!(await exists(resolved))) {
      problems.push(`${file}: link to a file that does not exist: ${target}`);
    }
  }
}

if (problems.length > 0) {
  console.error(
    `Public documentation check failed:\n- ${problems.join("\n- ")}`,
  );
  process.exitCode = 1;
} else {
  console.log(
    `Public documentation is consistent (${GUIDES.length} guides checked).`,
  );
}
