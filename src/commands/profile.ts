import { readFile } from "node:fs/promises";
import path from "node:path";

import { EXIT_CODE, PriozarError, type ExitCode } from "../core/errors.js";
import type { LogWriter } from "../core/logger.js";
import { confirmed, type Confirm } from "../profile/confirm.js";
import { parseProfileValue } from "../profile/files.js";
import { profileChangeSchema } from "../profile/schemas.js";
import { ProfileStore } from "../profile/store.js";

export interface ProfileCommandOptions {
  args: readonly string[];
  output: LogWriter;
  startDirectory: string;
  homeDirectory?: string;
  confirm?: Confirm;
}

const USAGE =
  "Usage: priozar profile init | show | propose <file> | approve | apply | except | mode";

function usage(output: LogWriter): ExitCode {
  output.stderr(USAGE);
  return EXIT_CODE.usage;
}

function refused(output: LogWriter): ExitCode {
  output.stderr("Not approved. Run this yourself in a terminal to confirm it.");
  return EXIT_CODE.conflict;
}

async function readJson(filePath: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(filePath, "utf8")) as unknown;
  } catch {
    return undefined;
  }
}

export async function runProfileCommand(
  options: ProfileCommandOptions,
): Promise<ExitCode> {
  try {
    return await dispatch(options);
  } catch (error) {
    if (!(error instanceof PriozarError)) throw error;
    options.output.stderr(error.message);
    return error.exitCode;
  }
}

async function dispatch(options: ProfileCommandOptions): Promise<ExitCode> {
  const { output } = options;
  const [action, ...rest] = options.args;
  const store = new ProfileStore(options.homeDirectory);

  if (action === "init" && rest.length === 0) {
    await store.init();
    output.stdout("Created an empty profile (version 1).");
    return EXIT_CODE.success;
  }
  if (action === "show" && rest.length === 0) {
    const profile = await store.read();
    if (!profile) {
      output.stderr("No profile. Run `priozar profile init`.");
      return EXIT_CODE.notFound;
    }
    output.stdout(JSON.stringify(profile, null, 2));
    return EXIT_CODE.success;
  }
  if (action === "propose" && rest.length === 1) {
    const file = path.resolve(options.startDirectory, rest[0]!);
    const change = parseProfileValue(
      profileChangeSchema,
      await readJson(file),
      "proposed profile",
    );
    await store.propose(change);
    output.stdout(
      "Proposal saved. It applies after you run `priozar profile approve`.",
    );
    return EXIT_CODE.success;
  }
  if (action === "approve" && rest.length === 0) {
    const change = await store.proposal();
    if (!change) {
      output.stderr("There is no proposed change to approve.");
      return EXIT_CODE.notFound;
    }
    output.stdout(JSON.stringify(change, null, 2));
    if (!(await confirmed("Approve this profile?", options.confirm))) {
      return refused(output);
    }
    const profile = await store.approve();
    output.stdout(`Profile is now version ${profile.version}.`);
    return EXIT_CODE.success;
  }
  return usage(output);
}
