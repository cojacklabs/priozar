import { HELP_REGISTRY } from "./registry.js";
import { HELP_GROUPS } from "./types.js";
import type {
  HelpArgument,
  HelpCommand,
  HelpOption,
  HelpSubcommand,
} from "./types.js";

const HELP_FLAGS = new Set(["-h", "--help"]);

export function findCommand(
  name: string,
  registry: readonly HelpCommand[] = HELP_REGISTRY,
): HelpCommand | undefined {
  return registry.find((command) => command.name === name);
}

const SHORT_VALUES = 24;

function inlineValues(option: HelpOption): boolean {
  return (
    option.values !== undefined &&
    option.values.join("|").length <= SHORT_VALUES
  );
}

function optionLabel(option: HelpOption): string {
  const value =
    option.values !== undefined && inlineValues(option)
      ? ` <${option.values.join("|")}>`
      : option.value
        ? ` ${option.value}`
        : "";
  return `${option.flag}${value}`;
}

function optionText(option: HelpOption): string {
  const choices =
    option.values !== undefined && !inlineValues(option)
      ? ` One of: ${option.values.join(", ")}.`
      : "";
  return `${option.required ? "Required. " : ""}${option.description}${choices}${
    option.repeatable ? " Can be repeated." : ""
  }`;
}

function wrap(
  text: string,
  width: number,
  indent: string,
  hanging = indent,
): string {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    if (line.length > 0 && line.length + word.length + 1 > width) {
      lines.push(line);
      line = word;
    } else {
      line = line.length > 0 ? `${line} ${word}` : word;
    }
  }
  if (line.length > 0) lines.push(line);
  return lines
    .map((entry, index) => `${index === 0 ? indent : hanging}${entry}`)
    .join("\n");
}

function table(rows: readonly (readonly [string, string])[]): string {
  const width = Math.min(
    Math.max(...rows.map(([label]) => label.length)) + 2,
    30,
  );
  return rows
    .map(([label, text]) => {
      const lead = `  ${label.padEnd(width)}`;
      if (label.length + 2 > width) {
        return `  ${label}\n${wrap(text, 76 - width, " ".repeat(width + 2))}`;
      }
      const wrapped = wrap(text, 76 - width, " ".repeat(width + 2));
      return `${lead}${wrapped.trimStart()}`;
    })
    .join("\n");
}

function optionRows(options: readonly HelpOption[]): string {
  return table([
    ...options.map(
      (option) => [optionLabel(option), optionText(option)] as const,
    ),
    ["-h, --help", "Show this help."] as const,
  ]);
}

function argumentRows(args: readonly HelpArgument[]): string {
  return table(
    args.map(
      (argument) =>
        [
          argument.name,
          `${argument.optional ? "Optional. " : ""}${argument.description}`,
        ] as const,
    ),
  );
}

function section(title: string, body: string | undefined): string {
  return body ? `\n${title}:\n${body}\n` : "";
}

export function renderCommandHelp(command: HelpCommand): string {
  const parts = [
    `priozar ${command.name}: ${command.summary}\n`,
    wrap(command.description, 78, ""),
    section("Usage", command.usage.map((line) => `  ${line}`).join("\n")),
    section(
      "Subcommands",
      command.subcommands
        ? table(
            command.subcommands.map((sub) => [sub.name, sub.summary] as const),
          )
        : undefined,
    ),
    section(
      "Arguments",
      command.arguments ? argumentRows(command.arguments) : undefined,
    ),
    section(
      "Switches",
      command.options || !command.subcommands
        ? optionRows(command.options ?? [])
        : table([["-h, --help", "Show this help."]]),
    ),
    section(
      "Examples",
      command.examples?.map((line) => `  ${line}`).join("\n"),
    ),
    section("What it does to the project", wrap(command.effects, 76, "  ")),
    section(
      "Notes",
      command.notes
        ?.map((note) => wrap(`- ${note}`, 76, "  ", "    "))
        .join("\n"),
    ),
    command.subcommands
      ? `\nRun "priozar ${command.name} <subcommand> --help" for the details of one subcommand.\n`
      : "",
  ];
  return parts
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
}

export function renderSubcommandHelp(
  command: HelpCommand,
  sub: HelpSubcommand,
): string {
  const parts = [
    `priozar ${command.name} ${sub.name}: ${sub.summary}\n`,
    section("Usage", `  ${sub.usage}`),
    section(
      "Arguments",
      sub.arguments ? argumentRows(sub.arguments) : undefined,
    ),
    section("Switches", optionRows(sub.options ?? [])),
    section("Examples", sub.examples?.map((line) => `  ${line}`).join("\n")),
    section(
      "What it does to the project",
      sub.effects ? wrap(sub.effects, 76, "  ") : undefined,
    ),
  ];
  return parts
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
}

/** True when a help switch appears before any `--` terminator. */
export function wantsHelp(
  args: readonly string[],
  command?: Pick<HelpCommand, "helpOnlyFirst">,
): boolean {
  if (command?.helpOnlyFirst) {
    return args.length > 0 && HELP_FLAGS.has(args[0] as string);
  }
  const end = args.indexOf("--");
  const scanned = end === -1 ? args : args.slice(0, end);
  return scanned.some((argument) => HELP_FLAGS.has(argument));
}

/**
 * Help text for `priozar <name> [subcommand]`, or undefined when the command
 * has no registry entry yet.
 */
export function helpFor(
  name: string,
  rest: readonly string[],
  registry: readonly HelpCommand[] = HELP_REGISTRY,
): string | undefined {
  const command = findCommand(name, registry);
  if (!command) return undefined;
  const candidate = rest.find((argument) => !argument.startsWith("-"));
  const sub = command.subcommands?.find((entry) => entry.name === candidate);
  return sub ? renderSubcommandHelp(command, sub) : renderCommandHelp(command);
}

const TITLE = "Priozar — AI development context and control plane";

const GLOBAL_OPTIONS = `Options:
  -h, --help        Show help. After a command, show that command's help.
  --project <path>  Run a project-scoped command in another repository.
  -v, --version     Show the installed Priozar version.`;

function commandRows(commands: readonly HelpCommand[]): string {
  const width = Math.max(...commands.map((command) => command.name.length)) + 2;
  return commands
    .map((command) => `  ${command.name.padEnd(width)}${command.summary}`)
    .join("\n");
}

/** The short help: commands by group, and how to get to the details. */
export function renderOverview(
  registry: readonly HelpCommand[] = HELP_REGISTRY,
): string {
  const groups = HELP_GROUPS.map((group) => {
    const commands = registry.filter((command) => command.group === group);
    return commands.length > 0 ? `${group}:\n${commandRows(commands)}` : "";
  }).filter(Boolean);
  return [
    TITLE,
    "Usage:\n  priozar <command> [subcommand] [switches]\n  priozar <command> --help      Show everything about one command\n  priozar help <command>        The same\n  priozar help --all            Every command with its usage lines",
    ...groups,
    GLOBAL_OPTIONS,
  ].join("\n\n");
}

/** The complete reference: every command with every usage line. */
export function renderFullHelp(
  registry: readonly HelpCommand[] = HELP_REGISTRY,
): string {
  const ordered = HELP_GROUPS.flatMap((group) =>
    registry.filter((command) => command.group === group),
  );
  const usage = HELP_GROUPS.map((group) => {
    const commands = registry.filter((command) => command.group === group);
    if (commands.length === 0) return "";
    return `${group}:\n${commands
      .flatMap((command) => command.usage.map((line) => `  ${line}`))
      .join("\n")}`;
  }).filter(Boolean);
  return [
    TITLE,
    "Usage:\n  priozar [command]",
    `Commands:\n${commandRows(ordered)}`,
    ...usage,
    GLOBAL_OPTIONS,
    'Run "priozar <command> --help" for what each switch does.',
  ].join("\n\n");
}
