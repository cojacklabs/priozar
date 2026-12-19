import path from "node:path";

import { parse as parseYaml } from "yaml";

/**
 * Readers for the dependency manifests of other stacks. Each one returns the
 * names a manifest declares, or null when the file has no reader. They are
 * deliberately forgiving: a line a reader does not understand declares nothing,
 * so an odd manifest can never make a rule look broken.
 */

const JSON_KEYS: Record<string, readonly string[]> = {
  "package.json": [
    "dependencies",
    "devDependencies",
    "optionalDependencies",
    "peerDependencies",
  ],
  "composer.json": ["require", "require-dev"],
};

/** Python names compare without case, dots or underscores (PEP 503). */
function pythonName(name: string): string[] {
  const trimmed = name.trim();
  if (!trimmed) return [];
  const normalized = trimmed.toLowerCase().replace(/[-_.]+/g, "-");
  return normalized === trimmed ? [trimmed] : [trimmed, normalized];
}

/** `requests[security]>=2 ; python_version < "3.9"` -> `requests` */
function requirementName(specifier: string): string {
  return (
    /^\s*([A-Za-z0-9][A-Za-z0-9._-]*)/.exec(
      specifier.split(";")[0] ?? "",
    )?.[1] ?? ""
  );
}

function stripComment(line: string): string {
  return line.replace(/\s+#.*$/, "").replace(/^\s*#.*$/, "");
}

function requirementsTxt(content: string): string[] {
  const names: string[] = [];
  for (const raw of content.split(/\r?\n/)) {
    const line = stripComment(raw).trim();
    // Options (`-r other.txt`, `--index-url`) and direct URLs name no package.
    if (!line || line.startsWith("-") || /^[a-z+]+:\/\//i.test(line)) continue;
    const egg = /#egg=([A-Za-z0-9._-]+)/.exec(raw);
    names.push(...pythonName(egg?.[1] ?? requirementName(line)));
  }
  return names;
}

/** Keys of the given TOML tables, such as `[tool.poetry.dependencies]`. */
function tomlTableKeys(content: string, tables: RegExp): string[] {
  const names: string[] = [];
  let inTable = false;
  for (const raw of content.split(/\r?\n/)) {
    const line = raw.trim();
    const header = /^\[([^\]]+)\]\s*$/.exec(line);
    if (header) {
      inTable = tables.test(header[1] ?? "");
      continue;
    }
    if (!inTable || !line || line.startsWith("#")) continue;
    const key = /^["']?([A-Za-z0-9][A-Za-z0-9._-]*)["']?\s*=/.exec(line)?.[1];
    if (key) names.push(key);
  }
  return names;
}

/** The text of every TOML table whose header matches. */
function tomlTableText(content: string, tables: RegExp): string {
  const body: string[] = [];
  let inTable = false;
  for (const raw of content.split(/\r?\n/)) {
    const header = /^\s*\[([^\]]+)\]\s*$/.exec(raw);
    if (header) {
      inTable = tables.test(header[1] ?? "");
      continue;
    }
    if (inTable) body.push(raw);
  }
  return body.join("\n");
}

function quotedRequirements(text: string): string[] {
  return [...text.matchAll(/["']([^"'\n]+)["']/g)].flatMap((item) =>
    pythonName(requirementName(item[1] ?? "")),
  );
}

function pyprojectToml(content: string): string[] {
  const names: string[] = [];
  const project = tomlTableText(content, /^project$/);
  const dependencies = /^\s*dependencies\s*=\s*\[([\s\S]*?)\]/m.exec(project);
  names.push(...quotedRequirements(dependencies?.[1] ?? ""));
  names.push(
    ...quotedRequirements(
      tomlTableText(
        content,
        /^(project\.optional-dependencies|dependency-groups)$/,
      ),
    ),
  );
  for (const key of tomlTableKeys(
    content,
    /^tool\.poetry\.(group\.[^.]+\.)?(dev-)?dependencies$/,
  )) {
    if (key !== "python") names.push(...pythonName(key));
  }
  return names;
}

function pipfile(content: string): string[] {
  return tomlTableKeys(content, /^(packages|dev-packages)$/).flatMap(
    pythonName,
  );
}

function goMod(content: string): string[] {
  const names: string[] = [];
  let inBlock = false;
  for (const raw of content.split(/\r?\n/)) {
    const line = raw.replace(/\/\/.*$/, "").trim();
    if (/^require\s*\(/.test(line)) {
      inBlock = true;
      continue;
    }
    if (inBlock && line === ")") {
      inBlock = false;
      continue;
    }
    const single = /^require\s+(\S+)\s+v/.exec(line);
    const blocked = inBlock ? /^(\S+)\s+v/.exec(line) : null;
    const name = single?.[1] ?? blocked?.[1];
    if (name) names.push(name);
  }
  return names;
}

function cargoToml(content: string): string[] {
  return tomlTableKeys(
    content,
    /^(dependencies|dev-dependencies|build-dependencies|workspace\.dependencies|target\.[^\]]+\.(dev-|build-)?dependencies)$/,
  );
}

function pubspecYaml(content: string): string[] {
  try {
    const document = parseYaml(content) as Record<string, unknown> | null;
    const names: string[] = [];
    for (const key of ["dependencies", "dev_dependencies"]) {
      const section = document?.[key];
      if (section && typeof section === "object") {
        names.push(...Object.keys(section));
      }
    }
    return names;
  } catch {
    return [];
  }
}

function gemfile(content: string): string[] {
  return [...content.matchAll(/^\s*gem\s+["']([^"']+)["']/gm)].map(
    (match) => match[1] ?? "",
  );
}

function mixExs(content: string): string[] {
  return [...content.matchAll(/\{\s*:([a-z_][a-z0-9_]*)\s*,/g)].map(
    (match) => match[1] ?? "",
  );
}

/** Maven coordinates are `group:artifact`, and the artifact alone is common. */
function pomXml(content: string): string[] {
  const names: string[] = [];
  for (const block of content.matchAll(
    /<dependency>([\s\S]*?)<\/dependency>/g,
  )) {
    const group = /<groupId>\s*([^<\s]+)\s*</.exec(block[1] ?? "")?.[1];
    const artifact = /<artifactId>\s*([^<\s]+)\s*</.exec(block[1] ?? "")?.[1];
    if (artifact)
      names.push(artifact, ...(group ? [`${group}:${artifact}`] : []));
  }
  return names;
}

function gradle(content: string): string[] {
  const names: string[] = [];
  for (const match of content.matchAll(
    /["']([A-Za-z0-9_.-]+):([A-Za-z0-9_.-]+)(?::[^"']*)?["']/g,
  )) {
    names.push(`${match[1]}:${match[2]}`, match[2] ?? "");
  }
  return names;
}

function dotnetProject(content: string): string[] {
  return [
    ...content.matchAll(/<PackageReference\s+[^>]*?Include\s*=\s*"([^"]+)"/gi),
  ].map((match) => match[1] ?? "");
}

function packageSwift(content: string): string[] {
  const names: string[] = [];
  for (const match of content.matchAll(/\.package\s*\([^)]*?\)/gs)) {
    const url = /url:\s*"[^"]*\/([^"/]+?)(?:\.git)?"/.exec(match[0]);
    const named = /name:\s*"([^"]+)"/.exec(match[0]);
    if (url?.[1]) names.push(url[1]);
    if (named?.[1]) names.push(named[1]);
  }
  return names;
}

function podfile(content: string): string[] {
  return [...content.matchAll(/^\s*pod\s+["']([^"'/]+)/gm)].map(
    (match) => match[1] ?? "",
  );
}

function jsonManifest(content: string, keys: readonly string[]): string[] {
  try {
    const manifest = JSON.parse(content) as Record<
      string,
      Record<string, unknown> | undefined
    >;
    return keys.flatMap((key) => Object.keys(manifest[key] ?? {}));
  } catch {
    return [];
  }
}

const READERS: Record<string, (content: string) => string[]> = {
  "requirements.txt": requirementsTxt,
  "pyproject.toml": pyprojectToml,
  Pipfile: pipfile,
  "go.mod": goMod,
  "Cargo.toml": cargoToml,
  "pubspec.yaml": pubspecYaml,
  Gemfile: gemfile,
  "mix.exs": mixExs,
  "pom.xml": pomXml,
  "build.gradle": gradle,
  "build.gradle.kts": gradle,
  "Package.swift": packageSwift,
  Podfile: podfile,
};
const PROJECT_EXTENSIONS = [".csproj", ".fsproj", ".vbproj"];

/** True when a reader exists for this file name. */
export function hasManifestReader(fileName: string): boolean {
  const name = path.basename(fileName);
  return (
    name in JSON_KEYS ||
    name in READERS ||
    PROJECT_EXTENSIONS.some((extension) => name.endsWith(extension)) ||
    /^requirements[-.\w]*\.txt$/.test(name)
  );
}

/** The dependency names a manifest declares; empty when it has no reader. */
export function readManifestNames(fileName: string, content: string): string[] {
  const name = path.basename(fileName);
  const keys = JSON_KEYS[name];
  if (keys) return jsonManifest(content, keys);
  if (PROJECT_EXTENSIONS.some((extension) => name.endsWith(extension))) {
    return dotnetProject(content);
  }
  if (/^requirements[-.\w]*\.txt$/.test(name)) return requirementsTxt(content);
  return READERS[name]?.(content) ?? [];
}
