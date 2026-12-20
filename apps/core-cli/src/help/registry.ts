import { PLANNING_COMMANDS } from "./planning.js";
import { INSTALLATION_COMMANDS } from "./installation.js";
import { GUARDRAIL_COMMANDS } from "./guardrails.js";
import { LIFECYCLE_COMMANDS } from "./lifecycle.js";
import type { HelpCommand, HelpOption } from "./types.js";

const JSON_OPTION: HelpOption = {
  flag: "--json",
  description: "Print the result as JSON instead of text.",
};

const LABEL = ["low", "medium", "high", "uncertain"] as const;

function factor(flag: string, meaning: string): HelpOption {
  return {
    flag,
    value: "<level>",
    values: LABEL,
    required: true,
    description: meaning,
  };
}

export const HELP_REGISTRY: readonly HelpCommand[] = [
  ...LIFECYCLE_COMMANDS,
  ...GUARDRAIL_COMMANDS,
  ...INSTALLATION_COMMANDS,
  ...PLANNING_COMMANDS,
  {
    name: "status",
    summary: "Show concise project status and relevant next commands",
    group: "Work lifecycle",
    description:
      "Shows where the project stands: the active work item, how much work is planned, blocked and completed, and the commands that make sense next. Run it at the start of a session.",
    usage: ["priozar status [--json] [--view <summary|work|next>]"],
    options: [
      JSON_OPTION,
      {
        flag: "--view",
        value: "<view>",
        values: ["summary", "work", "next"],
        description:
          "summary (default) shows the whole picture, work lists the work items, next shows only the suggested commands.",
      },
    ],
    examples: [
      "priozar status",
      "priozar status --view next",
      "priozar status --json",
    ],
    effects: "Reads project state. Changes nothing.",
    notes: [
      "Running priozar with no command shows the same status.",
      "priozar tui is a deprecated alias for status.",
    ],
  },
  {
    name: "decide",
    summary: "Record or supersede an architectural decision",
    group: "Decisions and memory",
    description:
      "Records a decision with its reasoning, so later sessions can find out why something was done. Every work item needs a decision linked with --work before it can be completed. Values that start with -- are read as switches, so word a value so it does not start with two dashes.",
    usage: [
      "priozar decide --statement <text> --reasoning <text> --consequence <text> --scope <tag> --keyword <tag> [--work <work-id>] [--kind <kind>] [--supersedes <decision-id>] [--evidence <evidence-id>]",
    ],
    options: [
      {
        flag: "--statement",
        value: "<text>",
        required: true,
        description: "What was decided, in one or two sentences.",
      },
      {
        flag: "--reasoning",
        value: "<text>",
        required: true,
        description: "Why this was decided and what was weighed.",
      },
      {
        flag: "--consequence",
        value: "<text>",
        required: true,
        repeatable: true,
        description: "What follows from the decision. Give at least one.",
      },
      {
        flag: "--scope",
        value: "<tag>",
        required: true,
        repeatable: true,
        description: "The area the decision covers, such as cli or memory.",
      },
      {
        flag: "--keyword",
        value: "<tag>",
        required: true,
        repeatable: true,
        description: "A word that helps priozar why find the decision.",
      },
      {
        flag: "--work",
        value: "<work-id>",
        repeatable: true,
        description:
          "Link the decision to a work item. Required before done for that item.",
      },
      {
        flag: "--kind",
        value: "<kind>",
        values: ["architecture", "bugfix", "feature-note", "skip-reason"],
        description:
          "bugfix and feature-note decisions feed the changelog. skip-reason is created by done --no-decision.",
      },
      {
        flag: "--supersedes",
        value: "<decision-id>",
        description: "Mark an earlier decision as replaced by this one.",
      },
      {
        flag: "--evidence",
        value: "<evidence-id>",
        repeatable: true,
        description: "Attach recorded evidence that supports the decision.",
      },
    ],
    examples: [
      'priozar decide --statement "Store memory as one file per item" --reasoning "A merge conflict touches one item, not the whole store" --consequence "Each file carries its own schemaVersion" --scope memory --keyword schema --work issue.memory-item-schema',
    ],
    effects: "Writes the decision to .priozar/state/decisions.json.",
    notes: [
      "Exit status 2 means a required switch is missing, a value is missing, or a single-use switch was repeated.",
    ],
  },
  {
    name: "strategy",
    summary: "Record explainable strategy assessments and their decision label",
    group: "Strategy and learning",
    description:
      "Scores a work item on eight factors and records a decision label: now, next, later or backlog. Each assessment also records a linked decision, so the reasoning stays searchable. Use it before starting significant work.",
    usage: [
      "priozar strategy assess <work-id> --alignment <level> --value <level> --risk <level> --cost <level> --evidence-strength <level> --dependency-pressure <level> --complexity <level> --release-constraint <level> --decision <label> --rationale <text> [--evidence <evidence-id>] [--supersedes <strategy-id>]",
      "priozar strategy list [--decision <label>] [--work <work-id>]",
      "priozar strategy show <id>",
      "priozar strategy history <work-id>",
    ],
    effects:
      "assess writes an assessment and a linked decision. list, show and history only read.",
    subcommands: [
      {
        name: "assess",
        summary: "Record an assessment for a work item",
        usage:
          "priozar strategy assess <work-id> --alignment <level> --value <level> ... --decision <label> --rationale <text>",
        arguments: [
          {
            name: "<work-id>",
            description: "The work item being assessed, such as issue.my-work.",
          },
        ],
        options: [
          factor(
            "--alignment",
            "How well the work fits the product direction.",
          ),
          factor("--value", "How much it is worth to users."),
          factor(
            "--risk",
            "How likely it is to go wrong or cost more than planned.",
          ),
          factor("--cost", "The effort it takes."),
          factor(
            "--evidence-strength",
            "How well the need is backed by evidence.",
          ),
          factor(
            "--dependency-pressure",
            "How much other planned work depends on it.",
          ),
          factor("--complexity", "How hard it is to build correctly."),
          factor(
            "--release-constraint",
            "How tightly a release date or version forces it.",
          ),
          {
            flag: "--decision",
            value: "<label>",
            values: ["now", "next", "later", "backlog"],
            required: true,
            description: "The resulting priority label.",
          },
          {
            flag: "--rationale",
            value: "<text>",
            required: true,
            description: "Why those scores lead to that label.",
          },
          {
            flag: "--evidence",
            value: "<evidence-id>",
            repeatable: true,
            description: "Attach recorded evidence.",
          },
          {
            flag: "--supersedes",
            value: "<strategy-id>",
            description: "Replace an earlier assessment of the same work.",
          },
        ],
        examples: [
          'priozar strategy assess issue.my-work --alignment high --value high --risk low --cost medium --evidence-strength medium --dependency-pressure low --complexity medium --release-constraint low --decision now --rationale "Asked for directly and low risk."',
        ],
        effects: "Writes the assessment and a linked decision.",
      },
      {
        name: "list",
        summary: "List assessments",
        usage: "priozar strategy list [--decision <label>] [--work <work-id>]",
        options: [
          {
            flag: "--decision",
            value: "<label>",
            values: ["now", "next", "later", "backlog"],
            description: "Only assessments with this label.",
          },
          {
            flag: "--work",
            value: "<work-id>",
            description: "Only assessments of this work item.",
          },
        ],
        effects: "Reads only.",
      },
      {
        name: "show",
        summary: "Show one assessment",
        usage: "priozar strategy show <id>",
        arguments: [
          {
            name: "<id>",
            description: "The assessment id, from strategy list.",
          },
        ],
        effects: "Reads only.",
      },
      {
        name: "history",
        summary: "Show every assessment of one work item, oldest first",
        usage: "priozar strategy history <work-id>",
        arguments: [{ name: "<work-id>", description: "The work item." }],
        effects: "Reads only.",
      },
    ],
    notes: [
      "Each factor takes low, medium, high or uncertain. Use uncertain when you cannot judge it yet.",
    ],
  },
  {
    name: "memory",
    summary: "List and show the project memory items",
    group: "Decisions and memory",
    description:
      "Reads the project's memory items: durable learnings, conventions, how-tos and gotchas kept as files in .priozar/memory/, such as memory.use-short-steps.json. A file this Priozar cannot read is listed as skipped, with the reason.",
    usage: ["priozar memory list [--json]", "priozar memory show <id>"],
    effects:
      "Reads only. These commands never change an item or the project. Adding items arrives in 0.3.7.",
    subcommands: [
      {
        name: "list",
        summary: "One line per item: id, status, kind, scope and title",
        usage: "priozar memory list [--json]",
        options: [
          {
            flag: "--json",
            description: "Print { items, skipped } as JSON.",
          },
        ],
        effects: "Reads only.",
      },
      {
        name: "show",
        summary: "Print one item as JSON",
        usage: "priozar memory show <id>",
        arguments: [
          {
            name: "<id>",
            description: "The item id, such as memory.use-short-steps.",
          },
        ],
        effects: "Reads only. Fails with a not-found status for an unknown id.",
      },
    ],
    notes: [
      "Exit status 0 on success, 2 for a usage error, not-found for an unknown id.",
    ],
  },
];
