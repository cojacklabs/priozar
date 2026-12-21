import { importMemory } from "../memory/import.js";
import { parseArgs } from "node:util";
import { readFile } from "node:fs/promises";
import {
  MEMORY_SCHEMA_VERSION,
  MEMORY_STATUSES,
  type MemoryItem,
} from "../memory/schema.js";
import {
  authorName,
  confirmMemory,
  requireTerminal,
  stdinBody,
} from "../memory/terminal.js";
import {
  checkedMemoryItem,
  createMemoryItem,
  MemoryRefusal,
  transitionMemory,
} from "../memory/store.js";
import { EXIT_CODE, type ExitCode } from "../core/errors.js";
import type { LogWriter } from "../core/logger.js";
import { discoverProjectRoot } from "../core/project.js";
import { loadMemoryItems } from "../memory/store.js";

export interface MemoryCommandOptions {
  args: readonly string[];
  output: LogWriter;
  startDirectory: string;
}

function usage(output: LogWriter): ExitCode {
  output.stderr(
    "Usage: priozar memory <add|propose|import|approve|reject|list|show>",
  );
  output.stderr('Run "priozar memory --help" for details.');
  return EXIT_CODE.usage;
}

const text = { type: "string" } as const;
function parse(args: string[]) {
  const parsed = parseArgs({
    args,
    allowPositionals: true,
    tokens: true,
    options: {
      apply: { type: "boolean" },
      message: text,
      kind: text,
      title: text,
      body: text,
      "body-file": text,
      stdin: { type: "boolean" },
      ref: { type: "string", multiple: true },
      scope: text,
      author: text,
      agent: text,
      session: text,
      supersedes: text,
      reason: text,
      status: text,
      json: { type: "boolean" },
    },
  });
  const seen = new Set<string>();
  for (const token of parsed.tokens) {
    if (token.kind !== "option") continue;
    if (token.name !== "ref" && seen.has(token.name))
      throw new Error("Repeated option");
    seen.add(token.name);
  }
  return parsed;
}

function nextId(title: string, taken: Set<string>) {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 110)
      .replace(/^-|-$/g, "") || "item";
  const base = "memory." + slug;
  let id = base;
  for (let index = 2; taken.has(id); index++) id = base + "-" + index;
  return id;
}

export async function runMemoryCommand(
  options: MemoryCommandOptions,
): Promise<ExitCode> {
  const { output } = options;
  const [action, ...args] = options.args;
  const common = [
    "kind",
    "title",
    "body",
    "body-file",
    "stdin",
    "ref",
    "scope",
  ];
  const allowed = new Map<string, string[]>([
    ["import", ["apply", "message"]],
    ["list", ["json", "status"]],
    ["show", []],
    ["approve", ["author"]],
    ["reject", ["author", "reason"]],
    ["add", [...common, "author", "supersedes"]],
    ["propose", [...common, "agent", "session"]],
  ]);
  const flags = allowed.get(action ?? "");
  if (!flags || !action) return usage(output);
  let parsed;
  try {
    parsed = parse(args);
  } catch {
    return usage(output);
  }
  const { values: v, positionals } = parsed;
  if (
    Object.keys(v).some((k) => !flags.includes(k)) ||
    Object.values(v).some(
      (value) => typeof value === "string" && !value.trim(),
    ) ||
    positionals.length !==
      (["approve", "reject", "show", "import"].includes(action) ? 1 : 0)
  )
    return usage(output);
  const project = await discoverProjectRoot({
    startDirectory: options.startDirectory,
  });
  const { items: all, skipped } = await loadMemoryItems(project.path);
  if (action === "show" || action === "list") {
    if (
      v.status !== undefined &&
      !MEMORY_STATUSES.some((status) => status === v.status)
    )
      return usage(output);
    const items = v.status
      ? all.filter((item) => item.status === v.status)
      : all;
    if (action === "show") {
      const item = items.find((candidate) => candidate.id === positionals[0]);
      if (!item) {
        output.stderr("No such memory item.");
        return EXIT_CODE.notFound;
      }
      output.stdout(JSON.stringify(item, null, 2));
      return EXIT_CODE.success;
    }
    const json = v.json;
    if (json) {
      options.output.stdout(JSON.stringify({ items, skipped }, null, 2));
      return EXIT_CODE.success;
    }
    const lines =
      items.length === 0
        ? ["No memory items."]
        : items.map(
            (item) =>
              `${item.id}  ${item.status}  ${item.kind}  ${item.scope}  ${item.title}`,
          );
    for (const entry of skipped) {
      lines.push(`Skipped ${entry.file}: ${entry.reason}`);
    }
    options.output.stdout(lines.join("\n"));
    return EXIT_CODE.success;
  }

  const root = project.path;
  const now = new Date().toISOString();
  try {
    if (action === "import") {
      await importMemory({
        root,
        file: positionals[0]!,
        message: v.message,
        apply: v.apply === true,
        existing: all,
        skipped,
        output,
      });
      return EXIT_CODE.success;
    }
    let item: MemoryItem;
    if (action === "approve" || action === "reject") {
      if (action === "reject" && !v.reason) return usage(output);
      const before = all.find((i) => i.id === positionals[0]);
      if (!before) {
        output.stderr("No such memory item.");
        return EXIT_CODE.notFound;
      }
      if (before.status !== "proposed")
        throw new MemoryRefusal("Only proposed items can be reviewed.");
      requireTerminal();
      const name = await authorName(root, v.author);
      item = checkedMemoryItem({
        ...before,
        updatedAt: now,
        ...(action === "approve"
          ? { status: "approved", approvedBy: name }
          : {
              status: "rejected",
              rejectedBy: name,
              rejectionReason: v.reason,
            }),
      });
      await confirmMemory(action, item);
      await transitionMemory(root, before, item);
    } else {
      const human = action === "add";
      if (
        !v.title ||
        !v.kind ||
        [v.body, v["body-file"], v.stdin].filter((x) => x !== undefined)
          .length !== 1 ||
        (!human && (!v.agent || !v.session))
      )
        return usage(output);
      if (human) requireTerminal();
      const body =
        v.body ??
        (v["body-file"]
          ? await readFile(v["body-file"], "utf8")
          : await stdinBody());
      if (!body.trim()) return usage(output);
      const references = v.ref?.map((raw) => {
        const split = raw.indexOf(":");
        if (split < 1 || !raw.slice(split + 1).trim())
          throw new MemoryRefusal("Expected a nonempty typed reference.");
        return { type: raw.slice(0, split), value: raw.slice(split + 1) };
      });
      const taken = new Set([
        ...all.map((i) => i.id),
        ...skipped.map((i) => i.file.slice(0, -5)),
      ]);
      const name = human ? await authorName(root, v.author) : undefined;
      item = checkedMemoryItem({
        schemaVersion: MEMORY_SCHEMA_VERSION,
        id: nextId(v.title, taken),
        title: v.title,
        kind: v.kind,
        body,
        references,
        scope: v.scope ?? "project",
        createdAt: now,
        updatedAt: now,
        ...(human
          ? {
              status: "approved",
              approvedBy: name,
              provenance: { type: "person", name },
            }
          : {
              status: "proposed",
              provenance: { type: "ai", agent: v.agent, session: v.session },
            }),
      });
      if (v.supersedes) {
        const before = all.find((i) => i.id === v.supersedes);
        if (!before || before.status !== "approved")
          throw new MemoryRefusal("Expected an approved item to supersede.");
        const after = checkedMemoryItem({
          ...before,
          updatedAt: now,
          status: "superseded",
          supersededBy: item.id,
        });
        await confirmMemory(action, item, before);
        await transitionMemory(root, before, after, item);
      } else {
        if (human) await confirmMemory(action, item);
        await createMemoryItem(root, item);
      }
    }
    output.stdout(item.id + "  " + item.status);
    return EXIT_CODE.success;
  } catch (error) {
    if (error instanceof MemoryRefusal) {
      output.stderr(error.message);
      return EXIT_CODE.invalidState;
    }
    output.stderr(
      "Unable to save memory. Check the input file, permissions and concurrent changes.",
    );
    return EXIT_CODE.filesystem;
  }
}
