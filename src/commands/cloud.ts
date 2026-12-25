import { readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import type { CliOutput } from "../../apps/core-cli/src/router.js";
import { link, openAfterEnter } from "../account/browser.js";
import {
  projectFolder,
  readLink,
  writeLink,
  type ProjectFolder,
} from "../account/link.js";
import {
  createProject,
  listMemory,
  MEMORY_ID,
  PROJECT_NAME,
  proposeMemory,
  readMemory,
  requestReview,
  type Connection,
} from "../account/memory.js";
import {
  accountError,
  defaultNetwork,
  discover,
  refresh,
  type AccountNetwork,
} from "../account/oauth.js";
import { openSessionVault, type SessionVault } from "../account/vault.js";
import { EXIT_CODE, type ExitCode } from "../core/errors.js";

export interface CloudCommandOptions {
  args: readonly string[];
  output: CliOutput;
  startDirectory: string;
  network?: AccountNetwork;
  openVault?: () => Promise<SessionVault>;
  offerBrowser?: (url: string) => Promise<void> | null;
}

// What each subcommand takes: positional arguments, then switches.
const SHAPE: Record<string, { names: [number, number]; flags: string[] }> = {
  link: { names: [0, 1], flags: [] },
  list: { names: [0, 0], flags: ["json"] },
  show: { names: [1, 1], flags: ["json"] },
  propose: {
    names: [1, 1],
    flags: ["content", "file", "replace-pending", "agent", "session"],
  },
  review: { names: [1, 1], flags: [] },
};

function parse(args: readonly string[]) {
  const [command = "", ...rest] = args;
  const shape = Object.hasOwn(SHAPE, command) ? SHAPE[command] : undefined;
  if (!shape) return null;
  try {
    const { values, positionals } = parseArgs({
      args: rest,
      allowPositionals: true,
      options: {
        json: { type: "boolean" },
        content: { type: "string" },
        file: { type: "string" },
        "replace-pending": { type: "boolean" },
        agent: { type: "string" },
        session: { type: "string" },
      },
    });
    const [least, most] = shape.names;
    if (
      positionals.length < least ||
      positionals.length > most ||
      Object.keys(values).some((flag) => !shape.flags.includes(flag))
    )
      return null;
    return { command, name: positionals[0], values };
  } catch {
    return null;
  }
}

/** Stored text is shown without control characters that a terminal obeys. */
const printable = (text: string) =>
  text.replace(/[^\P{Cc}\n\t]|\p{Bidi_Control}/gu, "");

async function connect(
  network: AccountNetwork,
  openVault: () => Promise<SessionVault>,
): Promise<Connection> {
  const vault = await openVault();
  const session = vault.get();
  if (!session) throw accountError("Not signed in. Run priozar login.");
  const service = await discover(network, session.server);
  const tokens = await refresh(
    network,
    service,
    session.clientId,
    session.refreshToken,
  );
  // Saved before anything else can fail: the old token may no longer work.
  if (tokens.refresh_token)
    vault.set({ ...session, refreshToken: tokens.refresh_token });
  return { network, service, accessToken: tokens.access_token };
}

async function linked(folder: ProjectFolder) {
  const project = await readLink(folder);
  if (!project)
    throw accountError("This project is not linked. Run priozar cloud link.");
  return project;
}

export async function runCloudCommand({
  args,
  output,
  startDirectory,
  network = defaultNetwork,
  openVault = openSessionVault,
  offerBrowser = openAfterEnter,
}: CloudCommandOptions): Promise<ExitCode> {
  const usage = (message = 'Run "priozar help cloud" for usage.') => {
    output.stderr(message);
    return EXIT_CODE.usage;
  };
  const parsed = parse(args);
  if (!parsed) return usage();
  const { command, name, values } = parsed;

  if (command === "link") {
    const folder = await projectFolder(startDirectory);
    const project = name ?? path.basename(folder.root);
    if (!PROJECT_NAME.test(project))
      return usage(
        "Give a project name of letters, numbers, dots, dashes or underscores: priozar cloud link <name>",
      );
    await createProject(await connect(network, openVault), project);
    await writeLink(folder, project);
    output.stdout(`Linked this folder to the hosted project "${project}".`);
    return EXIT_CODE.success;
  }

  if (name !== undefined && !MEMORY_ID.test(name))
    return usage(
      "A memory ID looks like memory.release-rules: lower case letters, numbers, dots and dashes.",
    );

  // Everything local is checked before the service is asked for anything.
  let content = values.content;
  let agent: { agentId: string; sessionId: string } | undefined;
  if (command === "propose") {
    if ((values.content === undefined) === (values.file === undefined))
      return usage("Give exactly one of --content or --file.");
    if (values.file !== undefined) {
      try {
        content = await readFile(
          path.resolve(startDirectory, values.file),
          "utf8",
        );
      } catch {
        return usage(`Could not read ${values.file}.`);
      }
    }
    if (!content?.trim()) return usage("The content is empty.");
    const { agent: agentId, session: sessionId } = values;
    if (agentId !== undefined || sessionId !== undefined) {
      if (
        !agentId ||
        !sessionId ||
        !PROJECT_NAME.test(agentId) ||
        !PROJECT_NAME.test(sessionId)
      )
        return usage("Give --agent and --session together.");
      agent = { agentId, sessionId };
    }
  }

  const project = await linked(await projectFolder(startDirectory));
  const to = await connect(network, openVault);

  if (command === "list") {
    const memory = await listMemory(to, project);
    if (values.json)
      output.stdout(JSON.stringify({ project, memory }, null, 2));
    else if (memory.length === 0)
      output.stdout(`No memory in "${project}" yet.`);
    else
      for (const item of memory)
        output.stdout(
          `${item.memoryId}  ${item.approvedVersion === null ? "nothing approved" : `approved version ${item.approvedVersion}`}  (last: ${item.lastAction})`,
        );
    return EXIT_CODE.success;
  }

  const id = name!;
  if (command === "show") {
    const found = await readMemory(to, project, id);
    output.stdout(
      values.json
        ? JSON.stringify({ project, ...found }, null, 2)
        : printable(found.content),
    );
    return EXIT_CODE.success;
  }

  if (command === "propose") {
    const current = (await listMemory(to, project)).find(
      (item) => item.memoryId === id,
    );
    const made = await proposeMemory(
      to,
      project,
      id,
      {
        content: content!,
        expectedRevision: current?.revision ?? null,
        replacePending: values["replace-pending"] ?? false,
      },
      agent,
    );
    output.stdout(
      `Proposed version ${made.version} of ${id}. It is not approved. To decide: priozar cloud review ${id}`,
    );
    return EXIT_CODE.success;
  }

  const review = await requestReview(to, project, id);
  output.stdout(
    `Open ${link(review.url)}\nand sign in again to approve or reject. The link works until ${new Date(review.expiresAt).toLocaleTimeString()}.\nThis command approves nothing.`,
  );
  const opened = offerBrowser(review.url);
  if (opened) {
    output.stdout("Press Enter to open it in your browser, or Ctrl+C to skip.");
    await opened;
  }
  return EXIT_CODE.success;
}
