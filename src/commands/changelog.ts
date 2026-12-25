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
  VERSION_PATTERN,
  type Release,
} from "../changelog/releases.js";
import { collectUpgrade, formatUpgrade } from "../changelog/upgrade.js";
import {
  readUpgradeRecord,
  writeUpgradeRecord,
} from "../changelog/upgrade-record.js";
import { resolveStateDirectoryPath } from "../core/state-directory.js";

const VERSION_ARGUMENT = new RegExp(`^v?${VERSION_PATTERN}$`);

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

export async function priozarChangelog(): Promise<string | undefined> {
  if (typeof __PRIOZAR_CHANGELOG__ === "string") return __PRIOZAR_CHANGELOG__;
  const file = priozarChangelogPath();
  return file ? readFile(file, "utf8") : undefined;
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
    versions.some((version) => !VERSION_ARGUMENT.test(version)) ||
    (versions.length === 1 && flags.includes("--all"))
  )
    return usage(options.output);

  const notes = await priozarChangelog();
  const releases = notes ? parseReleases(notes) : [];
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
  startDirectory: string;
}

/**
 * Lists the upgrade actions for the installed Priozar. It never runs them: an
 * agent applies the required ones only after the user approves. The one write is
 * `--acknowledge`, which records the installed version once the user has
 * handled the actions.
 */
export async function runUpgradeCommand(
  options: UpgradeCommandOptions,
): Promise<ExitCode> {
  const usage = (): ExitCode => {
    options.output.stderr(
      "Usage: priozar upgrade [--from <version>] [--json] | priozar upgrade --acknowledge",
    );
    return EXIT_CODE.usage;
  };
  let from: string | undefined;
  let json = false;
  let acknowledge = false;
  for (let index = 0; index < options.args.length; index += 1) {
    const argument = options.args[index]!;
    if (argument === "--json") json = true;
    else if (argument === "--acknowledge") acknowledge = true;
    else if (argument === "--from") {
      const value = options.args[(index += 1)]?.replace(/^v/, "");
      if (!value || !VERSION_ARGUMENT.test(value) || from !== undefined)
        return usage();
      from = value;
    } else return usage();
  }
  if (acknowledge && (from !== undefined || json)) return usage();

  const to = options.installedVersion;
  let projectRoot: string | undefined;
  try {
    projectRoot = (
      await discoverProjectRoot({ startDirectory: options.startDirectory })
    ).path;
  } catch {
    projectRoot = undefined;
  }

  if (acknowledge) {
    if (!projectRoot || !existsSync(resolveStateDirectoryPath(projectRoot))) {
      options.output.stderr(
        "No Priozar project found here. Run this inside an attached project.",
      );
      return EXIT_CODE.invalidState;
    }
    await writeUpgradeRecord(projectRoot, to);
    options.output.stdout(`Recorded that this project has reviewed ${to}.`);
    return EXIT_CODE.success;
  }

  let recorded: string | undefined;
  if (from === undefined && projectRoot) {
    recorded = (await readUpgradeRecord(projectRoot))?.reviewedVersion;
    if (recorded !== undefined) from = recorded;
  }

  const changelogPath = priozarChangelogPath();
  const releases = changelogPath
    ? parseReleases(await readFile(changelogPath, "utf8"))
    : [];
  if (releases.length === 0) {
    options.output.stderr("The Priozar release notes were not found.");
    return EXIT_CODE.notFound;
  }
  const steps = collectUpgrade(releases, to, from);
  if (json) {
    options.output.stdout(
      JSON.stringify(
        { from: from ?? null, to, recorded: recorded ?? null, steps },
        null,
        2,
      ),
    );
    return EXIT_CODE.success;
  }
  const lines = [formatUpgrade(steps, to, from)];
  if (recorded !== undefined) {
    lines.push(
      steps.length === 0
        ? `This project last reviewed ${recorded}, so it is up to date.`
        : `This project last reviewed ${recorded}. After the actions are handled, run: priozar upgrade --acknowledge`,
    );
  } else if (from === undefined && projectRoot) {
    lines.push(
      "This project has not recorded a reviewed version. After reviewing the actions, run: priozar upgrade --acknowledge",
    );
  }
  options.output.stdout(lines.join("\n\n"));
  return EXIT_CODE.success;
}
