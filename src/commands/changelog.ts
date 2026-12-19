import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import {
  compileChangelogSection,
  upsertChangelogSection,
} from "../changelog/compile.js";
import { EXIT_CODE, type ExitCode } from "../core/errors.js";
import type { LogWriter } from "../core/logger.js";
import { discoverProjectRoot } from "../core/project.js";
import { createDecisionStore } from "../decisions/store.js";
import {
  formatRelease,
  parseReleases,
  type Release,
} from "../changelog/releases.js";
import { collectUpgrade, formatUpgrade } from "../changelog/upgrade.js";

const execFileAsync = promisify(execFile);

export interface ChangelogCommandOptions {
  args: readonly string[];
  output: LogWriter;
  startDirectory: string;
}

function usage(output: LogWriter): ExitCode {
  output.stderr(
    "Usage: priozar changelog [<version>] [--all] [--json] | changelog compile [--since <git-tag>]",
  );
  return EXIT_CODE.usage;
}

/** Priozar's own release notes ship with the package, next to its package.json. */
export function priozarChangelogPath(): string | undefined {
  let directory = path.dirname(fileURLToPath(import.meta.url));
  for (let depth = 0; depth < 5; depth += 1) {
    const candidate = path.join(directory, "CHANGELOG.md");
    if (
      existsSync(path.join(directory, "package.json")) &&
      existsSync(candidate)
    )
      return candidate;
    directory = path.dirname(directory);
  }
  return undefined;
}

async function runReleaseNotes(
  options: ChangelogCommandOptions,
): Promise<ExitCode> {
  const flags = options.args.filter((argument) => argument.startsWith("--"));
  const versions = options.args.filter(
    (argument) => !argument.startsWith("--"),
  );
  const known = new Set(["--all", "--json"]);
  if (
    flags.some((flag) => !known.has(flag)) ||
    versions.length > 1 ||
    versions.some((version) => !/^v?\d+\.\d+\.\d+$/.test(version)) ||
    (versions.length === 1 && flags.includes("--all"))
  )
    return usage(options.output);

  const changelogPath = priozarChangelogPath();
  const releases = changelogPath
    ? parseReleases(await readFile(changelogPath, "utf8"))
    : [];
  if (releases.length === 0) {
    options.output.stderr("The Priozar release notes were not found.");
    return EXIT_CODE.notFound;
  }

  let selected: Release[];
  if (flags.includes("--all")) selected = releases;
  else if (versions.length === 1) {
    const version = versions[0]!.replace(/^v/, "");
    const match = releases.find((release) => release.version === version);
    if (!match) {
      options.output.stderr(
        `No release ${version}. Releases: ${releases.map((release) => release.version).join(", ")}.`,
      );
      return EXIT_CODE.notFound;
    }
    selected = [match];
  } else selected = [releases[0]!];

  options.output.stdout(
    flags.includes("--json")
      ? JSON.stringify(selected.length === 1 ? selected[0] : selected, null, 2)
      : selected.map(formatRelease).join("\n\n"),
  );
  return EXIT_CODE.success;
}

class UnknownGitTagError extends Error {
  constructor(readonly tag: string) {
    super(`Unknown git tag: ${tag}.`);
  }
}

async function resolveSinceTimestamp(
  projectRoot: string,
  sinceTag: string | undefined,
): Promise<string> {
  if (sinceTag !== undefined) {
    try {
      const { stdout } = await execFileAsync(
        "git",
        ["log", "-1", "--format=%aI", sinceTag],
        { cwd: projectRoot },
      );
      return stdout.trim();
    } catch {
      throw new UnknownGitTagError(sinceTag);
    }
  }

  try {
    const tag = (
      await execFileAsync("git", ["describe", "--tags", "--abbrev=0"], {
        cwd: projectRoot,
      })
    ).stdout.trim();
    const { stdout } = await execFileAsync(
      "git",
      ["log", "-1", "--format=%aI", tag],
      { cwd: projectRoot },
    );
    return stdout.trim();
  } catch {
    return new Date(0).toISOString();
  }
}

export async function runChangelogCommand(
  options: ChangelogCommandOptions,
): Promise<ExitCode> {
  const [action, flag, value, ...rest] = options.args;
  if (action !== "compile") return runReleaseNotes(options);
  if (rest.length > 0) {
    return usage(options.output);
  }
  if (flag !== undefined && (flag !== "--since" || !value)) {
    return usage(options.output);
  }

  const project = await discoverProjectRoot({
    startDirectory: options.startDirectory,
  });
  let sinceTimestamp: string;
  try {
    sinceTimestamp = await resolveSinceTimestamp(
      project.path,
      flag === "--since" ? value : undefined,
    );
  } catch (error) {
    if (error instanceof UnknownGitTagError) {
      options.output.stderr(error.message);
      return EXIT_CODE.invalidState;
    }
    throw error;
  }
  const { state } = await createDecisionStore(project.path).read();
  const section = compileChangelogSection({
    decisions: state.data.decisions,
    sinceTimestamp,
  });

  const changelogPath = path.join(project.path, "CHANGELOG.md");
  let existing: string;
  try {
    existing = await readFile(changelogPath, "utf8");
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error as NodeJS.ErrnoException).code === "ENOENT"
    ) {
      options.output.stderr("No CHANGELOG.md found in this project.");
      return EXIT_CODE.invalidState;
    }
    throw error;
  }

  const updated = upsertChangelogSection(existing, section);
  await writeFile(changelogPath, updated, "utf8");

  options.output.stdout(
    section
      ? "Compiled changelog entries into CHANGELOG.md."
      : "No qualifying decisions found; CHANGELOG.md unchanged.",
  );
  return EXIT_CODE.success;
}

export interface UpgradeCommandOptions {
  args: readonly string[];
  output: LogWriter;
  installedVersion: string;
}

/**
 * Lists the upgrade actions for the installed Priozar. It never runs them: an
 * agent applies the required ones only after the user approves.
 */
export async function runUpgradeCommand(
  options: UpgradeCommandOptions,
): Promise<ExitCode> {
  const usage = (): ExitCode => {
    options.output.stderr("Usage: priozar upgrade [--from <version>] [--json]");
    return EXIT_CODE.usage;
  };
  let from: string | undefined;
  let json = false;
  for (let index = 0; index < options.args.length; index += 1) {
    const argument = options.args[index]!;
    if (argument === "--json") json = true;
    else if (argument === "--from") {
      const value = options.args[(index += 1)]?.replace(/^v/, "");
      if (!value || !/^\d+\.\d+\.\d+$/.test(value) || from !== undefined)
        return usage();
      from = value;
    } else return usage();
  }

  const changelogPath = priozarChangelogPath();
  const releases = changelogPath
    ? parseReleases(await readFile(changelogPath, "utf8"))
    : [];
  if (releases.length === 0) {
    options.output.stderr("The Priozar release notes were not found.");
    return EXIT_CODE.notFound;
  }
  const to = options.installedVersion;
  const steps = collectUpgrade(releases, to, from);
  options.output.stdout(
    json
      ? JSON.stringify({ from: from ?? null, to, steps }, null, 2)
      : formatUpgrade(steps, to, from),
  );
  return EXIT_CODE.success;
}
