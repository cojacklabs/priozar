import { readFile } from "node:fs/promises";
import path from "node:path";

import { EXIT_CODE, PriozarError, type ExitCode } from "../core/errors.js";
import { discoverProjectRoot } from "../core/project.js";
import type { LogWriter } from "../core/logger.js";
import { adoptProfile, type ApplyRequest } from "../profile/apply.js";
import { confirmed, type Confirm } from "../profile/confirm.js";
import { approveException, proposeException } from "../profile/exceptions.js";
import { parseProfileValue } from "../profile/files.js";
import { ProjectProfileStore } from "../profile/project-store.js";
import { profileChangeSchema, profileModeSchema } from "../profile/schemas.js";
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

function parseApply(args: readonly string[]): ApplyRequest | null {
  const request: ApplyRequest = {};
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--mobile") request.mobile = true;
    else if (argument === "--no-mobile") request.mobile = false;
    else if (argument === "--payments") request.payments = true;
    else if (argument === "--no-payments") request.payments = false;
    else if (argument === "--mode") {
      const mode = profileModeSchema.safeParse(args[(index += 1)]);
      if (!mode.success) return null;
      request.mode = mode.data;
    } else return null;
  }
  return request;
}

async function apply(
  options: ProfileCommandOptions,
  request: ApplyRequest,
): Promise<ExitCode> {
  const { output } = options;
  const user = await new ProfileStore(options.homeDirectory).read();
  if (!user) {
    output.stderr("No profile. Run `priozar profile init`.");
    return EXIT_CODE.notFound;
  }
  const project = await discoverProjectRoot({
    startDirectory: options.startDirectory,
  });
  const store = new ProjectProfileStore(project.path);
  const next = await adoptProfile({
    projectRoot: project.path,
    user,
    current: await store.read(),
    request,
    ...(options.confirm ? { confirm: options.confirm } : {}),
  });
  if (!next) {
    if (!request.mode && !(await store.read())) {
      output.stderr(
        "Choose a mode: pass --mode strict (or --mode legacy from a terminal), or run this in a terminal to be asked.",
      );
      return EXIT_CODE.conflict;
    }
    return refused(output);
  }
  await store.write(next);
  output.stdout(
    `Applied profile version ${next.profileVersion} (${next.mode}).`,
  );
  for (const exception of next.exceptions) {
    if (!next.rules.some((rule) => rule.id === exception.ruleId)) {
      output.stdout(
        `The exception for ${exception.ruleId} names a rule that no longer exists.`,
      );
    }
  }
  return EXIT_CODE.success;
}

async function except(
  options: ProfileCommandOptions,
  args: readonly string[],
): Promise<ExitCode> {
  const { output } = options;
  const approving = args[0] === "approve";
  const ruleId = approving ? args[1] : args[0];
  const reason = approving ? undefined : args[2]?.trim();
  const valid = approving
    ? args.length === 2
    : args.length === 3 && args[1] === "--reason" && Boolean(reason);
  if (!ruleId || !valid) return usage(output);

  const project = await discoverProjectRoot({
    startDirectory: options.startDirectory,
  });
  const store = new ProjectProfileStore(project.path);
  const profile = await store.read();
  if (!profile?.rules.some((rule) => rule.id === ruleId)) {
    output.stderr(`This project has no profile rule ${ruleId}.`);
    return EXIT_CODE.notFound;
  }

  if (!approving) {
    const next = proposeException(profile, ruleId, reason!, new Date());
    if (!next) {
      output.stderr(`${ruleId} already has an approved exception.`);
      return EXIT_CODE.conflict;
    }
    await store.write(next);
    output.stdout(
      `Exception proposed. It applies after you run \`priozar profile except approve ${ruleId}\`.`,
    );
    return EXIT_CODE.success;
  }

  const proposal = profile.exceptions.find(
    (item) => item.ruleId === ruleId && item.status === "proposed",
  );
  if (!proposal) {
    output.stderr(`There is no proposed exception for ${ruleId}.`);
    return EXIT_CODE.notFound;
  }
  output.stdout(`${ruleId}: ${proposal.reason}`);
  if (!(await confirmed("Approve this exception?", options.confirm))) {
    return refused(output);
  }
  const latest = await store.read();
  const current = latest?.exceptions.find((item) => item.ruleId === ruleId);
  if (!latest || JSON.stringify(current) !== JSON.stringify(proposal)) {
    output.stderr("The proposal changed while you were reading it.");
    return EXIT_CODE.conflict;
  }
  await store.write(
    await approveException(project.path, latest, proposal, new Date()),
  );
  output.stdout(`Approved the exception for ${ruleId}.`);
  return EXIT_CODE.success;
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
    const profile = await store.approve(change);
    output.stdout(`Profile is now version ${profile.version}.`);
    return EXIT_CODE.success;
  }
  if (action === "except") return except(options, rest);
  if (action === "apply") {
    const request = parseApply(rest);
    return request ? apply(options, request) : usage(output);
  }
  if (action === "mode" && rest.length === 1) {
    const mode = profileModeSchema.safeParse(rest[0]);
    if (!mode.success) return usage(output);
    const project = await discoverProjectRoot({
      startDirectory: options.startDirectory,
    });
    if (!(await new ProjectProfileStore(project.path).read())) {
      output.stderr("This project has no profile. Run `profile apply`.");
      return EXIT_CODE.notFound;
    }
    return apply(options, { mode: mode.data });
  }
  return usage(output);
}
