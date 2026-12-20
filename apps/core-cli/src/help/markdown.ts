import { HELP_REGISTRY } from "./registry.js";
import { HELP_GROUPS } from "./types.js";
import type {
  HelpArgument,
  HelpCommand,
  HelpOption,
  HelpSubcommand,
} from "./types.js";

/** One generated Markdown file of the command reference. */
export interface CommandDoc {
  /** The file name inside docs/cli/. */
  file: string;
  content: string;
}

const GENERATED =
  "_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._";

function cell(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/\n/g, " ");
}

function optionValue(option: HelpOption): string {
  if (option.values) return option.values.join(", ");
  return option.value ? `\`${option.value}\`` : "none";
}

function optionTable(options: readonly HelpOption[]): string {
  return [
    "| Switch | Value | Required | Description |",
    "| --- | --- | --- | --- |",
    ...options.map((option) => {
      const note = option.repeatable ? " Can be repeated." : "";
      return `| \`${option.flag}\` | ${cell(optionValue(option))} | ${
        option.required ? "yes" : "no"
      } | ${cell(option.description)}${note} |`;
    }),
  ].join("\n");
}

function argumentTable(args: readonly HelpArgument[]): string {
  return [
    "| Argument | Description |",
    "| --- | --- |",
    ...args.map(
      (argument) =>
        `| \`${argument.name}\` | ${cell(
          `${argument.optional ? "Optional. " : ""}${argument.description}`,
        )} |`,
    ),
  ].join("\n");
}

function fenced(lines: readonly string[]): string {
  return ["```text", ...lines, "```"].join("\n");
}

function section(
  level: number,
  title: string,
  body: string | undefined,
): string[] {
  return body ? [`${"#".repeat(level)} ${title}`, "", body, ""] : [];
}

function subcommandBody(
  command: HelpCommand,
  sub: HelpSubcommand,
  level: number,
): string[] {
  return [
    `${"#".repeat(level)} priozar ${command.name} ${sub.name}`,
    "",
    sub.summary,
    "",
    fenced(sub.usage.split("\n").map((line) => line.trim())),
    "",
    ...(sub.arguments ? [argumentTable(sub.arguments), ""] : []),
    ...(sub.options && sub.options.length > 0
      ? [optionTable(sub.options), ""]
      : []),
    ...(sub.examples ? [fenced(sub.examples), ""] : []),
    ...(sub.effects ? [`**What it does:** ${sub.effects}`, ""] : []),
  ];
}

export function renderCommandMarkdown(command: HelpCommand): string {
  return [
    `# priozar ${command.name}`,
    "",
    command.summary,
    "",
    command.description,
    "",
    ...section(2, "Usage", fenced(command.usage)),
    ...(command.subcommands
      ? section(
          2,
          "Subcommands",
          [
            "| Subcommand | What it does |",
            "| --- | --- |",
            ...command.subcommands.map(
              (sub) =>
                `| [\`${sub.name}\`](#priozar-${command.name}-${sub.name}) | ${cell(sub.summary)} |`,
            ),
          ].join("\n"),
        )
      : []),
    ...section(
      2,
      "Arguments",
      command.arguments ? argumentTable(command.arguments) : undefined,
    ),
    ...section(
      2,
      "Switches",
      command.options && command.options.length > 0
        ? optionTable(command.options)
        : undefined,
    ),
    ...section(
      2,
      "Examples",
      command.examples ? fenced(command.examples) : undefined,
    ),
    ...section(2, "What it does to the project", command.effects),
    ...section(
      2,
      "Notes",
      command.notes?.map((note) => `- ${note}`).join("\n"),
    ),
    ...(command.subcommands ?? []).flatMap((sub) =>
      subcommandBody(command, sub, 2),
    ),
    "---",
    "",
    "[All commands](README.md)",
    "",
    GENERATED,
    "",
  ].join("\n");
}

export function renderIndexMarkdown(
  registry: readonly HelpCommand[] = HELP_REGISTRY,
): string {
  const groups = HELP_GROUPS.flatMap((group) => {
    const commands = registry.filter((command) => command.group === group);
    if (commands.length === 0) return [];
    return [
      `## ${group}`,
      "",
      "| Command | What it does |",
      "| --- | --- |",
      ...commands.map(
        (command) =>
          `| [\`${command.name}\`](${command.name}.md) | ${cell(command.summary)} |`,
      ),
      "",
    ];
  });
  return [
    "# Priozar commands",
    "",
    "One page for every command, with each subcommand and every switch. People and AI agents can use the same pages.",
    "",
    "## Get help from the CLI",
    "",
    fenced([
      "priozar help                      # this list, grouped",
      "priozar help --all                # every command with its usage lines",
      "priozar <command> --help          # one command, in full",
      "priozar <command> <subcommand> -h # one subcommand",
      "priozar help <command>            # the same as --help",
    ]),
    "",
    "Help exits with status 0. A usage mistake exits with status 2 and prints the line to run for help.",
    "",
    "Every command also accepts `--project <path>` before it, to run in another repository, and `priozar use <name> <command>` to reach a registered project by name.",
    "",
    "A value that starts with `--` is read as a switch, so word values so they do not start with two dashes.",
    "",
    ...groups,
    "For the walkthroughs and the reasoning behind the commands, see the [CLI reference](../PRIOZAR_CLI_REFERENCE.md).",
    "",
    GENERATED,
    "",
  ].join("\n");
}

/** Every file of docs/cli/, in a stable order. */
export function commandDocs(
  registry: readonly HelpCommand[] = HELP_REGISTRY,
): CommandDoc[] {
  return [
    { file: "README.md", content: renderIndexMarkdown(registry) },
    ...registry
      .map((command) => ({
        file: `${command.name}.md`,
        content: renderCommandMarkdown(command),
      }))
      .sort((a, b) => a.file.localeCompare(b.file)),
  ];
}
