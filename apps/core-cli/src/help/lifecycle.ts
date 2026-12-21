import type { HelpCommand, HelpOption } from "./types.js";

const INCLUDE: HelpOption = {
  flag: "--include",
  value: "<pattern>",
  repeatable: true,
  description:
    "A file pattern the work may change, such as src/memory/**. Give at least one for a task or issue.",
};

const EXCLUDE: HelpOption = {
  flag: "--exclude",
  value: "<pattern>",
  repeatable: true,
  description: "A file pattern the work must not change.",
};

const NAME: HelpOption = {
  flag: "--name",
  value: "<name>",
  required: true,
  description: "A short title for the work.",
};

const DESCRIPTION: HelpOption = {
  flag: "--description",
  value: "<text>",
  required: true,
  description: "What the work is and why it exists.",
};

export const LIFECYCLE_COMMANDS: readonly HelpCommand[] = [
  {
    name: "add",
    summary: "Create a feature, phase, task, or issue",
    group: "Work lifecycle",
    description:
      "Creates a planned work item. A feature holds phases, a phase holds tasks, and an issue is standalone work. Tasks and issues carry a file scope that guardrails enforce once the work is started. Write the id Priozar prints, because start needs it.",
    usage: [
      "priozar add feature --name <name> --description <text>",
      "priozar add phase --feature <feature-id> --name <name> --description <text>",
      "priozar add task --phase <phase-id> --name <name> --description <text> --include <pattern> [--include <pattern>] [--exclude <pattern>]",
      "priozar add issue --name <name> --description <text> --include <pattern> [--include <pattern>] [--exclude <pattern>]",
    ],
    subcommands: [
      {
        name: "feature",
        summary: "A large goal made of phases",
        usage: "priozar add feature --name <name> --description <text>",
        options: [NAME, DESCRIPTION],
        effects: "Writes a planned feature to .priozar/state/work.json.",
      },
      {
        name: "phase",
        summary: "A stage of a feature, made of tasks",
        usage:
          "priozar add phase --feature <feature-id> --name <name> --description <text>",
        options: [
          {
            flag: "--feature",
            value: "<feature-id>",
            required: true,
            description: "The feature this phase belongs to.",
          },
          NAME,
          DESCRIPTION,
        ],
        effects: "Writes a planned phase to .priozar/state/work.json.",
      },
      {
        name: "task",
        summary: "A unit of work inside a phase",
        usage:
          "priozar add task --phase <phase-id> --name <name> --description <text> --include <pattern> [--exclude <pattern>]",
        options: [
          {
            flag: "--phase",
            value: "<phase-id>",
            required: true,
            description: "The phase this task belongs to.",
          },
          NAME,
          DESCRIPTION,
          { ...INCLUDE, required: true },
          EXCLUDE,
        ],
        effects: "Writes a planned task to .priozar/state/work.json.",
      },
      {
        name: "issue",
        summary: "Standalone work that is not part of a feature",
        usage:
          "priozar add issue --name <name> --description <text> --include <pattern> [--exclude <pattern>]",
        options: [NAME, DESCRIPTION, { ...INCLUDE, required: true }, EXCLUDE],
        examples: [
          'priozar add issue --name "Fix the footer link" --description "The footer links to the wrong page." --include apps/website/**',
        ],
        effects: "Writes a planned issue to .priozar/state/work.json.",
      },
    ],
    effects:
      "Writes the new item to .priozar/state/work.json. It does not start the work.",
    notes: [
      "A switch that does not apply to the kind is an error: --include and --exclude do not apply to a feature or phase.",
      "Values that start with -- are read as switches.",
    ],
  },
  {
    name: "start",
    summary: "Start a task or issue and open a session",
    group: "Work lifecycle",
    description:
      "Makes a planned task or issue the active work and opens a session for it. Guardrails and the context packet then apply to that work. Only one item can be active at a time.",
    usage: ["priozar start <task|issue> <id>"],
    arguments: [
      { name: "<task|issue>", description: "The kind of work item." },
      {
        name: "<id>",
        description:
          "The work id printed by add, such as issue.fix-the-footer-link.",
      },
    ],
    examples: ["priozar start issue issue.fix-the-footer-link"],
    effects:
      "Writes the active work and a new session under .priozar/state. Selects the doctrines for the session.",
    notes: [
      "A paused item is continued with resume, not start.",
      "Link a decision with decide --work <id> before done.",
    ],
  },
  {
    name: "done",
    summary: "Complete active work and close its session",
    group: "Work lifecycle",
    description:
      "Completes the active task or issue and closes its session. It refuses unless a decision is linked to the work. In a strict project it also refuses while the project breaks its adopted profile.",
    usage: ['priozar done [--no-decision "<reason>"]'],
    options: [
      {
        flag: "--no-decision",
        value: "<reason>",
        description:
          "Close the work without a decision. Priozar records a skip-reason decision with your reason, so the bypass stays visible.",
      },
    ],
    examples: [
      "priozar done",
      'priozar done --no-decision "Docs-only typo, nothing to decide"',
    ],
    effects:
      "Marks the active work completed and closes the session. With --no-decision it also writes a skip-reason decision.",
    notes: [
      "Run priozar decide --work <id> first, so the reason for the change is recorded.",
      "Exit status 2 for an unexpected argument, and an invalid-state status when no decision is linked or the profile blocks closing.",
    ],
  },
  {
    name: "pause",
    summary: "Pause active work and close its session",
    group: "Work lifecycle",
    description:
      "Sets the active work aside, with a reason, and closes its session. Use it when you stop before the work is finished, so the next session knows why. Continue it later with resume.",
    usage: ['priozar pause "<reason>"'],
    arguments: [
      {
        name: '"<reason>"',
        description: "Why you are stopping. Quote it as one argument.",
      },
    ],
    examples: ['priozar pause "Waiting for the release approval"'],
    effects:
      "Marks the active work paused with your reason and closes the session.",
  },
  {
    name: "resume",
    summary: "Resume paused work and open a new session",
    group: "Work lifecycle",
    description:
      "Continues a paused task or issue by making it the active work again and opening a new session.",
    usage: ["priozar resume <task|issue> <id>"],
    arguments: [
      { name: "<task|issue>", description: "The kind of work item." },
      { name: "<id>", description: "The paused work id." },
    ],
    examples: ["priozar resume issue issue.fix-the-footer-link"],
    effects:
      "Makes the item active and writes a new session under .priozar/state.",
  },
  {
    name: "recap",
    summary: "Summarize current work and session state",
    group: "Work lifecycle",
    description:
      "Summarizes the active work, the last session and what is paused or planned. Use it after a break to see where you left off. On a fresh clone it first rebuilds the local session files.",
    usage: ["priozar recap"],
    examples: ["priozar recap"],
    effects:
      "Reads project state. On a fresh clone it recreates missing local session files.",
    notes: ["It takes no arguments."],
  },
  {
    name: "why",
    summary: "Search decision rationale",
    group: "Decisions and memory",
    description:
      "Finds recorded decisions and shows their reasoning, so you can learn why something is the way it is before changing it. Give a query, a work item, or ask for history.",
    usage: [
      "priozar why --query <text> [--work <work-id>] [--history] [--limit <count>]",
      "priozar why --work <work-id>",
      "priozar why --history",
    ],
    options: [
      {
        flag: "--query",
        value: "<text>",
        description: "Words to search for in decisions and their keywords.",
      },
      {
        flag: "--work",
        value: "<work-id>",
        repeatable: true,
        description: "Only decisions linked to this work item.",
      },
      {
        flag: "--history",
        description: "Include decisions that a later decision replaced.",
      },
      {
        flag: "--limit",
        value: "<count>",
        description: "Show at most this many matches. The default is 10.",
      },
    ],
    examples: [
      'priozar why --query "memory schema"',
      "priozar why --work issue.memory-item-schema-0-3-5",
    ],
    effects: "Reads decisions. Changes nothing.",
    notes: ["Give at least one of --query, --work or --history."],
  },
  {
    name: "context",
    summary: "Generate the active work build packet",
    group: "Work lifecycle",
    description:
      "Compiles the packet an AI reads before working: the active work, its scope, the decisions and doctrines that apply, and the guardrails. Run it after start.",
    usage: ["priozar context [--explain]"],
    options: [
      {
        flag: "--explain",
        description:
          "After the packet, show why each part was included, and the trace links that touch this work.",
      },
    ],
    examples: ["priozar context", "priozar context --explain"],
    effects:
      "Writes the packet as a file under .priozar/ for the active work, and prints it.",
    notes: ["It needs active work. Run start first."],
  },
  {
    name: "doctor",
    summary: "Check Priozar installation health",
    group: "Guardrails and quality",
    description:
      "Checks that Priozar is installed and healthy here: the Node version, the global registry, the project root, the agent contract, file access, the installation state, upgrade review, and memory items. It prints one line per check as PASS, WARN or FAIL.",
    usage: [
      "priozar doctor",
      "priozar doctor --mcp [--installations]",
      "priozar doctor --installations",
    ],
    options: [
      {
        flag: "--mcp",
        description:
          "Verify the local CLI and MCP builds and compare advertised and discovered tool names.",
      },
      {
        flag: "--installations",
        description:
          "List distinct Priozar launchers on PATH without running them.",
      },
    ],
    examples: ["priozar doctor --installations --mcp"],
    effects:
      "Reads the installation. On a fresh clone it recreates missing local session files.",
    notes: [
      "Either flag runs only the selected read-only diagnostics. No project or internet connection is required.",
      "Exit status 0 when nothing fails (warnings are allowed), and an invalid-state status when a check fails.",
    ],
  },
];
