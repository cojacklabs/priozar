// The help registry is the single source for every piece of CLI help: the
// per-command --help text, the grouped command list, the CLI reference
// document and the MCP get_cli_reference content.

export interface HelpOption {
  /** The switch exactly as typed, for example "--json". */
  flag: string;
  /** Placeholder for the value, for example "<text>". Omit for a plain switch. */
  value?: string;
  /** A fixed set of accepted values, shown as <a|b|c>. */
  values?: readonly string[];
  required?: boolean;
  /** The switch may be given more than once. */
  repeatable?: boolean;
  description: string;
}

export interface HelpArgument {
  name: string;
  description: string;
  optional?: boolean;
}

export interface HelpSubcommand {
  name: string;
  summary: string;
  usage: string;
  arguments?: readonly HelpArgument[];
  options?: readonly HelpOption[];
  examples?: readonly string[];
  /** What the subcommand reads or writes, in one sentence. */
  effects?: string;
}

export interface HelpCommand {
  name: string;
  /** One line for the command list. */
  summary: string;
  group: HelpGroup;
  /** A short paragraph: what the command is for and when to use it. */
  description: string;
  usage: readonly string[];
  arguments?: readonly HelpArgument[];
  options?: readonly HelpOption[];
  subcommands?: readonly HelpSubcommand[];
  examples?: readonly string[];
  /** What the command reads or writes, in one sentence. */
  effects: string;
  /** Extra notes: exit statuses, deprecation, requirements. */
  notes?: readonly string[];
  /** Only a leading help switch is help. Used by `use`, which forwards the rest. */
  helpOnlyFirst?: boolean;
}

export const HELP_GROUPS = [
  "Work lifecycle",
  "Decisions and memory",
  "Strategy and learning",
  "Guardrails and quality",
  "Planning and design",
  "Projects and installation",
] as const;

export type HelpGroup = (typeof HELP_GROUPS)[number];
