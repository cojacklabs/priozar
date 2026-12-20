import { EXIT_CODE, type ExitCode } from "../core/errors.js";
import type { LogWriter } from "../core/logger.js";
import { discoverProjectRoot } from "../core/project.js";
import { loadMemoryItems } from "../memory/store.js";

export interface MemoryCommandOptions {
  args: readonly string[];
  output: LogWriter;
  startDirectory: string;
}

export const MEMORY_HELP = `priozar memory: read the project's memory items

Usage:
  priozar memory list [--json]
  priozar memory show <id>
  priozar memory --help

Subcommands:
  list   One line per item: id, status, kind, scope and title. A file this
         Priozar cannot read is listed as skipped, with the reason.
  show   Print one item as JSON. It fails if the id is unknown.

Switches:
  --json        With list, print { items, skipped } as JSON.
  -h, --help    Show this help.

Items are files in .priozar/memory/, such as memory.use-short-steps.json.
These commands only read. They never change an item or the project.
Adding items arrives in a later release.

Exit status: 0 on success, 2 for a usage error, and a not-found status when
show is given an unknown id.`;

function usage(output: LogWriter): ExitCode {
  output.stderr("Usage: priozar memory list [--json] | memory show <id>");
  return EXIT_CODE.usage;
}

/** Read-only for now. Capture arrives in 0.3.6. */
export async function runMemoryCommand(
  options: MemoryCommandOptions,
): Promise<ExitCode> {
  const [action, ...rest] = options.args;
  if (
    action === "--help" ||
    action === "-h" ||
    action === "help" ||
    rest.includes("--help") ||
    rest.includes("-h")
  ) {
    options.output.stdout(MEMORY_HELP);
    return EXIT_CODE.success;
  }
  const json = rest.includes("--json");
  const operands = rest.filter((argument) => argument !== "--json");
  const listing = action === "list" && operands.length === 0;
  const showing = action === "show" && operands.length === 1 && !json;
  if (!listing && !showing) return usage(options.output);

  const project = await discoverProjectRoot({
    startDirectory: options.startDirectory,
  });
  const { items, skipped } = await loadMemoryItems(project.path);

  if (showing) {
    const item = items.find((candidate) => candidate.id === operands[0]);
    if (!item) {
      options.output.stderr(`No memory item ${operands[0]}.`);
      return EXIT_CODE.notFound;
    }
    options.output.stdout(JSON.stringify(item, null, 2));
    return EXIT_CODE.success;
  }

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
