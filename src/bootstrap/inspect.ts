import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { discoverProjectRoot, type ProjectMarker } from "../core/project.js";
import {
  isManifestName,
  MANIFEST_EXTENSIONS,
} from "../core/known-manifests.js";
import { inspectInstallation } from "../commands/init.js";
import { BOOTSTRAP_ARTIFACT_IDS, bootstrapManifestSchema } from "./manifest.js";
import { resolveStateDirectoryPath } from "../core/state-directory.js";

export interface BootstrapReport {
  projectRoot: string;
  marker: ProjectMarker | "none";
  installation: "absent" | "current" | "legacy" | "partial";
  manifests: string[];
  projectTypes: string[];
  nextAction: "initialize" | "migrate" | "repair" | "ready";
  legacyInventory: string[];
  migrationPlan: {
    status: "not-applicable" | "available" | "review-required";
    reason?: string;
  };
}

export async function inspectBootstrap(
  startDirectory: string,
): Promise<BootstrapReport> {
  let project: { path: string; marker: ProjectMarker | "none" };
  try {
    project = await discoverProjectRoot({ startDirectory });
  } catch {
    project = { path: path.resolve(startDirectory), marker: "none" };
  }
  const entries = await readdir(project.path, { withFileTypes: true }).catch(
    () => [],
  );
  const manifests = entries
    .filter(
      (entry) =>
        (entry.isFile() || entry.name.endsWith(".xcodeproj")) &&
        isManifestName(entry.name),
    )
    // Project files are reported as a pattern, such as "*.sln", as before.
    .map((entry) => {
      const extension = MANIFEST_EXTENSIONS.find((suffix) =>
        entry.name.endsWith(suffix),
      );
      return extension ? `*${extension}` : entry.name;
    })
    .sort()
    .filter((name, index, all) => all.indexOf(name) === index);
  const installation = await inspectInstallation(project.path);
  const legacyInventory =
    installation.status === "legacy"
      ? await listLegacyFiles(installation.directory)
      : [];
  const projectTypes = await detectProjectTypes(project.path, manifests);
  const nextAction =
    installation.status === "absent"
      ? "initialize"
      : installation.status === "legacy"
        ? "migrate"
        : installation.status === "partial"
          ? "repair"
          : "ready";
  return {
    projectRoot: project.path,
    marker: project.marker,
    installation: installation.status,
    manifests,
    projectTypes,
    nextAction,
    legacyInventory,
    migrationPlan:
      installation.status !== "legacy"
        ? { status: "not-applicable" }
        : legacyInventory.includes("package.json")
          ? { status: "available" }
          : {
              status: "review-required",
              reason:
                "Legacy package metadata is missing; manual review is required.",
            },
  };
}

async function readText(file: string): Promise<string> {
  try {
    return await readFile(file, "utf8");
  } catch {
    return "";
  }
}

/** The stacks a project's manifests point to, such as "flutter" or "android". */
async function detectProjectTypes(
  root: string,
  manifests: readonly string[],
): Promise<string[]> {
  const types = new Set<string>();
  for (const manifest of manifests) {
    if (["package.json", "deno.json", "deno.jsonc"].includes(manifest)) {
      types.add(manifest === "package.json" ? "node" : "deno");
    } else if (
      ["pyproject.toml", "requirements.txt", "Pipfile", "setup.py"].includes(
        manifest,
      )
    ) {
      types.add("python");
    } else if (manifest === "Cargo.toml") types.add("rust");
    else if (manifest === "go.mod") types.add("go");
    else if (manifest === "pom.xml") types.add("java");
    else if (manifest === "Gemfile") types.add("ruby");
    else if (manifest === "composer.json") types.add("php");
    else if (manifest === "mix.exs") types.add("elixir");
    else if (manifest === "pubspec.yaml") {
      types.add("dart");
      if (
        /^\s+flutter:\s*$|sdk:\s*flutter/m.test(
          await readText(path.join(root, manifest)),
        )
      ) {
        types.add("flutter");
      }
    } else if (
      ["Package.swift", "Podfile"].includes(manifest) ||
      manifest === "*.xcodeproj"
    ) {
      types.add("swift");
    } else if (/^(build|settings)\.gradle(\.kts)?$/.test(manifest)) {
      types.add("gradle");
      if (
        manifest.startsWith("build.") &&
        /com\.android|android\s*\{/.test(
          await readText(path.join(root, manifest)),
        )
      ) {
        types.add("android");
      }
    } else if (/^\*\.(sln|csproj|fsproj|vbproj)$/.test(manifest)) {
      types.add("dotnet");
    }
  }
  return [...types];
}

async function listLegacyFiles(directory: string): Promise<string[]> {
  const files: string[] = [];
  async function walk(current: string): Promise<void> {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      const candidate = path.join(current, entry.name);
      if (entry.isDirectory()) await walk(candidate);
      else if (entry.isFile()) files.push(path.relative(directory, candidate));
    }
  }
  await walk(directory);
  return files.sort();
}

export async function scaffoldBootstrapManifest(
  projectRoot: string,
): Promise<string> {
  const manifestPath = path.join(
    resolveStateDirectoryPath(path.resolve(projectRoot)),
    "bootstrap",
    "manifest.json",
  );
  await mkdir(path.dirname(manifestPath), { recursive: true });
  const report = await inspectBootstrap(projectRoot);
  await writeFile(
    manifestPath,
    `${JSON.stringify(
      bootstrapManifestSchema.parse({
        version: "0.12.0",
        report,
        artifacts: BOOTSTRAP_ARTIFACT_IDS.map((id) => ({
          id,
          status: "planned",
        })),
      }),
      null,
      2,
    )}\n`,
    { encoding: "utf8", flag: "wx" },
  );
  return manifestPath;
}
