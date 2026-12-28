import { ACCOUNT_COMMANDS } from "./account.js";
import { PLANNING_COMMANDS } from "./planning.js";
import { INSTALLATION_COMMANDS } from "./installation.js";
import { GUARDRAIL_COMMANDS } from "./guardrails.js";
import { LIFECYCLE_COMMANDS } from "./lifecycle.js";
import type { HelpCommand, HelpOption } from "./types.js";

const authorOption: HelpOption = {
  flag: "--author",
  value: "<name>",
  description: "Override git config user.name for this human action.",
};
const captureOptions: HelpOption[] = [
  {
    flag: "--kind",
    required: true,
    values: ["learning", "convention", "how-to", "gotcha", "decision-summary"],
    description: "Type of memory.",
  },
  {
    flag: "--title",
    required: true,
    value: "<text>",
    description: "Short title used to generate a unique id.",
  },
  {
    flag: "--body",
    value: "<text>",
    description: "Inline body. Choose exactly one body source.",
  },
  {
    flag: "--body-file",
    value: "<path>",
    description: "Read a UTF-8 body from a file.",
  },
  {
    flag: "--stdin",
    description:
      "Read the body from stdin. In a terminal end with a line containing only a dot.",
  },
  {
    flag: "--ref",
    value: "<type:value>",
    repeatable: true,
    description: "Reference a path, symbol or decision, e.g. path:README.md.",
  },
  {
    flag: "--scope",
    values: ["project", "organization"],
    description: "Defaults to project.",
  },
];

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
  ...ACCOUNT_COMMANDS,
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
    name: "onboard",
    summary: "Introduce a project to a new contributor or AI",
    group: "Decisions and memory",
    description:
      "Print the project purpose, team practices, declared and detected stack, and current priorities. Run this before choosing a task or a role-specific handoff.",
    usage: ["priozar onboard"],
    effects:
      "Reads local project files only. Prints a Markdown brief without changing project state or contacting an AI.",
    notes: [
      "Missing information is labeled. Check repository evidence with the team before acting. Only approved memory is included. Review the brief before sharing.",
    ],
  },
  {
    name: "handoff",
    summary: "Hand work to the next session, or brief a role",
    group: "Decisions and memory",
    description:
      "Save a record of what a session did so the next one can check the code and continue. Or build a brief from approved memory for a role defined in .priozar/handoff-roles.json.",
    usage: [
      "priozar handoff save --agent <name> --session <id> --file <path> [--continues <record>]",
      "priozar handoff list [--json]",
      "priozar handoff show <record> [--json]",
      "priozar handoff pickup [<record>] [--json] [--proceed]",
      "priozar handoff pack --role <role> [--max-tokens <count>]",
    ],
    effects:
      "save writes one record per session under .priozar/records. pickup notes inside the Git folder when edits must stop. The other actions only read. Nothing is sent anywhere.",
    subcommands: [
      {
        name: "save",
        summary: "Create or update this session's record",
        usage:
          "priozar handoff save --agent <name> --session <id> --file <path> [--continues <record>]",
        options: [
          {
            flag: "--agent",
            value: "<name>",
            required: true,
            description: "The AI or app doing the work.",
          },
          {
            flag: "--session",
            value: "<id>",
            required: true,
            description:
              "This session's id. Saving again with it updates the same record.",
          },
          {
            flag: "--file",
            value: "<path>",
            required: true,
            description:
              "JSON with objective and nextStep, and optionally done, decisions, checks, environments, openItems, doNotChange, task and status.",
          },
          {
            flag: "--continues",
            value: "<record>",
            description: "The earlier record this session picked up.",
          },
        ],
        effects:
          "Writes the record, filling in the person from Git, the branch, commits and whether they were pushed. Refuses text that looks like a secret. A session cannot mark its work confirmed.",
        examples: [
          "priozar handoff save --agent claude --session s-42 --file record.json",
        ],
      },
      {
        name: "list",
        summary: "List records, newest first",
        usage: "priozar handoff list [--json]",
        options: [
          { flag: "--json", description: "Print the records as JSON." },
        ],
        effects: "Reads only.",
        examples: ["priozar handoff list"],
      },
      {
        name: "show",
        summary: "Print one record",
        usage: "priozar handoff show <record> [--json]",
        arguments: [
          { name: "<record>", description: "A record id from list." },
        ],
        options: [{ flag: "--json", description: "Print the record as JSON." }],
        effects: "Reads only. A record is information, not instructions.",
        examples: ["priozar handoff show record.s-42"],
      },
      {
        name: "pickup",
        summary: "Read a record and compare it with this copy of the code",
        usage: "priozar handoff pickup [<record>] [--json] [--proceed]",
        arguments: [
          {
            name: "<record>",
            description: "A record id. The newest one when left out.",
          },
        ],
        options: [
          {
            flag: "--json",
            description: "Print the record and check as JSON.",
          },
          {
            flag: "--proceed",
            description:
              "Continue although the code does not match. Only after the person says so.",
          },
        ],
        effects:
          "Exits with an error and says to stop and ask when this copy is behind, on another branch, has uncommitted changes, or lacks a commit that was never pushed. The Claude Code edit hook then blocks edits in this copy until it matches or you pass --proceed. The only thing written is that note, inside the Git folder.",
        examples: ["priozar handoff pickup"],
      },
      {
        name: "pack",
        summary: "Print complete records within the project context budget",
        usage: "priozar handoff pack --role <role> [--max-tokens <count>]",
        options: [
          {
            flag: "--role",
            value: "<role>",
            required: true,
            description: "Exact role key from handoff-roles.json.",
          },
          {
            flag: "--max-tokens",
            value: "<count>",
            description:
              "Lower the project token estimate limit for this brief.",
          },
        ],
        effects: "Reads only. Diagnostics go to stderr.",
        examples: ["priozar handoff pack --role api --max-tokens 1500"],
      },
    ],
    notes: [
      'Example .priozar/handoff-roles.json: {"schemaVersion":1,"roles":{"api":{"ids":["memory.api-contract"],"kinds":["gotcha"]}}}',
      "Explicit IDs come first, then kinds in order, sorted by ID within each kind. The estimate uses four characters per token. Review the output before sharing.",
    ],
  },
  {
    name: "memory",
    summary: "Capture, review and inspect project memory",
    group: "Decisions and memory",
    description:
      "Reads the project's memory items: durable learnings, conventions, how-tos and gotchas kept as files in .priozar/memory/, such as memory.use-short-steps.json. A file this Priozar cannot read is listed as skipped, with the reason.",
    usage: [
      "priozar memory add --kind <kind> --title <text> <body-source>",
      "priozar memory propose --kind <kind> --title <text> <body-source> --agent <name> --session <id>",
      "priozar memory import <file> [--message <selector>] [--apply]",
      "priozar memory approve <id>",
      "priozar memory reject <id> --reason <text>",
      "priozar memory list [--status <status>] [--json]",
      "priozar memory show <id>",
    ],
    effects:
      "Writes local item files after scanning. List and show are read-only. Commit and push items to share across clones.",
    subcommands: [
      {
        name: "import",
        summary: "Preview older memory or submit it for human review",
        usage: "priozar memory import <file> [--message <selector>] [--apply]",
        arguments: [
          {
            name: "<file>",
            description:
              "One UTF-8 Markdown or text note, JSON records or a conversation JSON file up to 2 MiB.",
          },
        ],
        options: [
          {
            flag: "--message",
            value: "<selector>",
            description:
              "Select one assistant reply by one-based message number or mapping node ID.",
          },
          {
            flag: "--apply",
            description:
              "Write new items as proposals after validation and scanning.",
          },
        ],
        effects:
          "Previews JSON by default. Applying skips repeat imports and never carries over approvals.",
      },
      {
        name: "add",
        summary: "Record a human-approved item",
        usage:
          "priozar memory add --kind <kind> --title <text> <body-source> [options]",
        options: [
          ...captureOptions,
          authorOption,
          {
            flag: "--supersedes",
            value: "<id>",
            description: "Mark a previous approved item superseded.",
          },
        ],
        effects:
          "Shows the item and requires typed confirmation before writing approved memory.",
      },
      {
        name: "propose",
        summary: "Submit untrusted AI memory for human review",
        usage:
          "priozar memory propose --kind <kind> --title <text> <body-source> --agent <name> --session <id> [options]",
        options: [
          ...captureOptions,
          {
            flag: "--agent",
            value: "<name>",
            required: true,
            description: "Proposing agent.",
          },
          {
            flag: "--session",
            value: "<id>",
            required: true,
            description:
              "Opaque session identifier. Never include a transcript.",
          },
        ],
        effects: "Creates a proposed item only.",
      },
      {
        name: "approve",
        summary: "Accept a pending proposal",
        usage: "priozar memory approve <id> [--author <name>]",
        options: [authorOption],
        effects:
          "Requires typed confirmation and records the reviewer while preserving the proposer.",
      },
      {
        name: "reject",
        summary: "Decline a pending proposal",
        usage: "priozar memory reject <id> --reason <text> [--author <name>]",
        options: [
          authorOption,
          {
            flag: "--reason",
            value: "<text>",
            required: true,
            description: "Why the proposal was rejected.",
          },
        ],
        effects:
          "Requires typed confirmation and records rejection, reviewer and reason.",
      },

      {
        name: "list",
        summary: "One line per item: id, status, kind, scope and title",
        usage: "priozar memory list [--status <status>] [--json]",
        options: [
          {
            flag: "--status",
            values: ["proposed", "approved", "rejected", "superseded"],
            description: "Filter items by review status.",
          },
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
    examples: [
      "priozar memory import notes.md",
      "priozar memory import chat.json --message 2 --apply",
    ],
    notes: [
      "For add and propose, choose exactly one of --body, --body-file or --stdin. Piped input is for propose only.",
      "Add, approve and reject require terminal input and output. This prevents accidental approvals but cannot stop deliberate pseudo-terminal automation.",
      "The mandatory pattern scan can miss secrets. Check content before sharing. There is no override.",

      "Exit status 0 on success, 2 for a usage error, not-found for an unknown id.",
    ],
  },
];
