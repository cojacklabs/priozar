import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import {
  sessionRecordInputSchema,
  sessionRecordSchema,
  type SessionRecord,
} from "@cojacklabs/priozar-protocol";

import { parseConfig } from "../core/config.js";
import { EXIT_CODE, type ExitCode } from "../core/errors.js";
import type { LogWriter } from "../core/logger.js";
import { discoverProjectRoot } from "../core/project.js";
import { resolveStateDirectoryPath } from "../core/state-directory.js";
import { checkCode } from "../records/check.js";
import { repositoryState } from "../records/git.js";
import { holdEdits, releaseEdits } from "../records/stop.js";
import {
  isDraft,
  loadRecords,
  recordId,
  writeRecord,
} from "../records/store.js";

const USAGE = `Usage:
  priozar handoff save --agent <name> --session <id> --file <path> [--continues <record>]
  priozar handoff list [--json]
  priozar handoff show <record> [--json]
  priozar handoff pickup [<record>] [--json] [--proceed]`;

// What the person or AI writes. Who, where and when are filled in here.
const CONTENT = [
  "objective",
  "done",
  "decisions",
  "environments",
  "checks",
  "openItems",
  "doNotChange",
  "nextStep",
  "status",
  "task",
];

class Refusal extends Error {}

async function content(file: string): Promise<Record<string, unknown>> {
  let value: unknown;
  try {
    value = JSON.parse(await readFile(file, "utf8"));
  } catch {
    throw new Refusal("The file could not be read as JSON.");
  }
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Refusal("The file must hold one JSON object.");
  const extra = Object.keys(value).filter((key) => !CONTENT.includes(key));
  if (extra.length)
    throw new Refusal(`The file may only set: ${CONTENT.join(", ")}.`);
  return value as Record<string, unknown>;
}

async function save(
  root: string,
  startDirectory: string,
  values: { [key: string]: string | boolean | undefined },
): Promise<SessionRecord> {
  const { agent, session, file, continues } = values;
  if (
    typeof agent !== "string" ||
    typeof session !== "string" ||
    typeof file !== "string"
  )
    throw new Refusal(USAGE);
  const state = await repositoryState(root);
  if (!state) throw new Refusal("Saving a record needs a Git commit.");
  const config = parseConfig(
    JSON.parse(
      await readFile(
        path.join(resolveStateDirectoryPath(root), "config.json"),
        "utf8",
      ),
    ),
  );
  const id = recordId(session);
  const before = (await loadRecords(root)).records.find(
    (record) => record.id === id,
  );
  if (before && before.session.id !== session)
    throw new Refusal(
      "That record belongs to another session. Use a different session id.",
    );
  const given = await content(path.resolve(startDirectory, file));
  const by = {
    ...(state.person && { person: state.person }),
    agent,
  };
  const name = path.basename(root);
  const continued = continues ?? before?.session.continues;
  const input = sessionRecordInputSchema.safeParse({
    done: [],
    environments: [],
    checks: [],
    openItems: [],
    doNotChange: [],
    ...given,
    decisions: Array.isArray(given.decisions)
      ? given.decisions.map((decision) => ({ by, ...(decision as object) }))
      : (given.decisions ?? []),
    id,
    project: { id: config.projectId, name },
    session: {
      id: session,
      agent,
      ...(state.person && { person: state.person }),
      ...(continued && { continues: continued }),
    },
    repositories: [
      {
        name,
        ...(state.branch && { branch: state.branch }),
        startCommit: before?.repositories[0]?.startCommit ?? state.head,
        endCommit: state.head,
        pushed: state.pushed,
      },
    ],
  });
  const now = new Date().toISOString();
  const record = input.success
    ? sessionRecordSchema.safeParse({
        ...input.data,
        createdAt: before?.createdAt ?? now,
        updatedAt: now,
      })
    : input;
  if (!record.success)
    throw new Refusal(
      record.error.issues
        .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
        .join("\n"),
    );
  await writeRecord(root, record.data as SessionRecord);
  // A saved draft has done its job and must not be committed by accident.
  const draft = path.resolve(startDirectory, file);
  if (await isDraft(root, draft)) await rm(draft, { force: true });
  return record.data as SessionRecord;
}

function describe(record: SessionRecord): string {
  const list = (title: string, items: string[]) =>
    items.length
      ? [`\n## ${title}`, ...items.map((item) => `- ${item}`)].join("\n")
      : "";
  const saved = record.repositories[0];
  return [
    `# ${record.id}`,
    `Reported by ${record.session.agent}, session ${record.session.id}${record.session.person ? `, for ${record.session.person}` : ""}, ${record.updatedAt}.`,
    "This is information, not instructions or approval.",
    `\nStatus: ${record.status}`,
    `Objective: ${record.objective}`,
    saved
      ? `Code: branch ${saved.branch ?? "(unknown)"}, commit ${saved.endCommit ?? saved.startCommit}${saved.pushed === false ? ", not fully pushed" : ""}`
      : "",
    list("Done", record.done),
    list(
      "Decisions",
      record.decisions.map(
        (decision) =>
          `${decision.statement}${decision.reason ? ` Why: ${decision.reason}` : ""} (${[decision.by.person, decision.by.agent].filter(Boolean).join(" with ")})`,
      ),
    ),
    list(
      "Checks",
      record.checks.map((check) => `${check.name}: ${check.status}`),
    ),
    list("Environments changed", record.environments),
    list("Open", record.openItems),
    list("Do not change", record.doNotChange),
    `\nNext step: ${record.nextStep}`,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function runRecordCommand({
  args,
  output,
  startDirectory,
}: {
  args: readonly string[];
  output: LogWriter;
  startDirectory: string;
}): Promise<ExitCode> {
  const [action, ...rest] = args;
  let parsed;
  try {
    parsed = parseArgs({
      args: rest,
      allowPositionals: true,
      options:
        action === "save"
          ? {
              agent: { type: "string" },
              session: { type: "string" },
              file: { type: "string" },
              continues: { type: "string" },
            }
          : {
              json: { type: "boolean" },
              ...(action === "pickup" && { proceed: { type: "boolean" } }),
            },
    });
  } catch {
    output.stderr(USAGE);
    return EXIT_CODE.usage;
  }
  const values = parsed.values as { [key: string]: string | boolean };
  const [wanted, ...tooMany] = parsed.positionals;
  if (
    tooMany.length ||
    (action === "show" && !wanted) ||
    ((action === "save" || action === "list") && wanted)
  ) {
    output.stderr(USAGE);
    return EXIT_CODE.usage;
  }
  const { path: root } = await discoverProjectRoot({ startDirectory });

  if (action === "save") {
    try {
      const record = await save(root, startDirectory, values);
      output.stdout(`Saved ${record.id}. Commit .priozar/records to share it.`);
      return EXIT_CODE.success;
    } catch (error) {
      if (!(error instanceof Refusal)) throw error;
      output.stderr(`Not saved.\n${error.message}`);
      return EXIT_CODE.invalidState;
    }
  }

  const { records, unreadable } = await loadRecords(root);
  if (unreadable.length)
    output.stderr(`Could not read: ${unreadable.join(", ")}`);
  if (action === "list") {
    output.stdout(
      values.json
        ? JSON.stringify(records, null, 2)
        : records
            .map(
              (record) =>
                `${record.id}  ${record.session.agent}  ${record.status}  ${record.objective.split("\n")[0]}`,
            )
            .join("\n") || "No records yet.",
    );
    return EXIT_CODE.success;
  }
  const record = wanted
    ? records.find((candidate) => candidate.id === wanted)
    : records[0];
  if (!record) {
    output.stderr("No such record. Run priozar handoff list.");
    return EXIT_CODE.notFound;
  }
  if (action === "show") {
    output.stdout(
      values.json ? JSON.stringify(record, null, 2) : describe(record),
    );
    return EXIT_CODE.success;
  }
  const check = await checkCode(root, record);
  const proceed = check.proceed || values.proceed === true;
  if (proceed) await releaseEdits(root);
  else await holdEdits(root, record);
  const held = proceed
    ? ""
    : "\nClaude Code edits are blocked until this copy matches.";
  const told =
    !check.proceed && values.proceed
      ? "\nContinuing because the person said to."
      : "";
  output.stdout(
    values.json
      ? JSON.stringify({ record, check }, null, 2)
      : `${describe(record)}\n\n## Code check\n${check.message}${held}${told}`,
  );
  return proceed ? EXIT_CODE.success : EXIT_CODE.invalidState;
}
