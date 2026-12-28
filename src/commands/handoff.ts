import { lstat, readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";
import { parseConfig } from "../core/config.js";
import { EXIT_CODE, type ExitCode } from "../core/errors.js";
import type { LogWriter } from "../core/logger.js";
import { resolveContainedProjectPath } from "../core/paths.js";
import { discoverProjectRoot } from "../core/project.js";
import { resolveStateDirectoryPath } from "../core/state-directory.js";
import { buildHandoff, handoffRoles, roleName } from "../memory/handoff.js";
import { loadMemoryItems } from "../memory/store.js";
import { runRecordCommand } from "./handoff-records.js";

async function readSettings(root: string, name: string): Promise<unknown> {
  const file = path.join(resolveStateDirectoryPath(root), name);
  await resolveContainedProjectPath(root, file);
  if (!(await lstat(file)).isFile()) throw new Error("Expected a regular file");
  return JSON.parse(await readFile(file, "utf8"));
}

export async function runHandoffCommand({
  args,
  output,
  startDirectory,
}: {
  args: readonly string[];
  output: LogWriter;
  startDirectory: string;
}): Promise<ExitCode> {
  if (["save", "list", "show", "pickup"].includes(args[0] ?? ""))
    return runRecordCommand({ args, output, startDirectory });
  let role: string;
  let limit: number | undefined;
  try {
    const { values } = parseArgs({
      args: args.slice(1),
      options: {
        role: { type: "string", multiple: true },
        "max-tokens": { type: "string", multiple: true },
      },
    });
    const budgets = values["max-tokens"] ?? [];
    if (args[0] !== "pack" || values.role?.length !== 1 || budgets.length > 1)
      throw new Error();
    role = roleName.parse(values.role[0]);
    if (budgets[0] !== undefined) {
      limit = Number(budgets[0]);
      if (!/^[1-9]\d*$/.test(budgets[0]) || !Number.isSafeInteger(limit))
        throw new Error();
    }
  } catch {
    output.stderr(
      "Usage: priozar handoff pack --role <role> [--max-tokens <positive integer>]",
    );
    return EXIT_CODE.usage;
  }
  const { path: root } = await discoverProjectRoot({ startDirectory });
  let settings;
  let budget;
  try {
    budget = parseConfig(await readSettings(root, "config.json")).contextBudget
      .maxTokens;
    settings = handoffRoles.parse(
      await readSettings(root, "handoff-roles.json"),
    );
  } catch {
    output.stderr(
      "Check project config.json and handoff-roles.json in the Priozar directory. Run priozar handoff --help for an example.",
    );
    return EXIT_CODE.invalidState;
  }
  const selection = Object.hasOwn(settings.roles, role)
    ? settings.roles[role]
    : undefined;
  if (!selection) {
    output.stderr("Unknown role. Check handoff-roles.json.");
    return EXIT_CODE.notFound;
  }
  const { items, skipped } = await loadMemoryItems(root);
  if (skipped.length)
    output.stderr(
      "Some memory files could not be read. Run priozar memory list to inspect them.",
    );
  try {
    const pack = buildHandoff(
      role,
      selection,
      items,
      Math.min(limit ?? budget, budget),
    );
    if (pack.warning) output.stderr(pack.warning);
    output.stdout(pack.text);
    return EXIT_CODE.success;
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    output.stderr("Budget too small for a handoff. Increase the token limit.");
    return EXIT_CODE.usage;
  }
}
