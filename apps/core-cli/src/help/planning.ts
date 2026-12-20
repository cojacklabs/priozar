import type { HelpCommand, HelpOption, HelpSubcommand } from "./types.js";

const SCHEMA: HelpOption = {
  flag: "--schema",
  description:
    "Print the JSON Schema for the input file instead of running. It takes no file.",
};

const JSON_FILE = {
  name: "<json-file>",
  description: "A JSON file inside the project.",
} as const;

function sub(
  name: string,
  summary: string,
  usage: string,
  extra: Partial<HelpSubcommand> = {},
): HelpSubcommand {
  return { name, summary, usage, effects: "Reads only.", ...extra };
}

const HYPOTHESIS_STATUS = ["proposed", "testing", "confirmed", "refuted"];
const EXPERIMENT_STATUS = ["planned", "running", "completed", "abandoned"];
const EVIDENCE_KINDS = [
  "analytics",
  "beta-feedback",
  "support-ticket",
  "bug-report",
  "usability-study",
  "experiment-result",
  "performance-metric",
  "interview",
  "ai-evaluation",
];
const PLANNING_KINDS = [
  "feature-brief",
  "technical-plan",
  "design-brief",
  "user-stories",
  "acceptance-criteria",
];

export const PLANNING_COMMANDS: readonly HelpCommand[] = [
  {
    name: "artifact",
    summary:
      "Register, inspect, approve, or supersede shared project artifacts",
    group: "Planning and design",
    description:
      "Shared artifacts are the documents AI agents hand to each other and to you: brainstorms, requirements, plans, architecture, reviews and handoffs. Each has an id, a kind, the work it belongs to, and an approval state.",
    usage: [
      "priozar artifact register <json-file>",
      "priozar artifact import <file> --id <artifact-id> --kind <kind> --title <title> --agent <agent-id> --work <work-id>",
      "priozar artifact list",
      "priozar artifact show <artifact-id>",
      "priozar artifact approve <artifact-id> --by <actor>",
      "priozar artifact supersede <artifact-id> <json-file>",
    ],
    subcommands: [
      sub(
        "register",
        "Register an artifact described in a JSON file",
        "priozar artifact register <json-file>",
        {
          arguments: [JSON_FILE],
          effects: "Writes the artifact under .priozar/.",
        },
      ),
      sub(
        "import",
        "Register an existing file as an artifact, by reference",
        "priozar artifact import <file> --id <artifact-id> --kind <kind> --title <title> --agent <agent-id> --work <work-id>",
        {
          arguments: [
            { name: "<file>", description: "A file inside the project." },
          ],
          options: [
            {
              flag: "--id",
              value: "<artifact-id>",
              required: true,
              description:
                "A new id that starts with artifact., such as artifact.plan.memory.",
            },
            {
              flag: "--kind",
              value: "<kind>",
              values: [
                "brainstorm",
                "research",
                "requirements",
                "plan",
                "architecture",
                "design",
                "validation",
                "review",
                "handoff",
              ],
              required: true,
              description: "What the artifact is.",
            },
            {
              flag: "--title",
              value: "<title>",
              required: true,
              description: "A short title.",
            },
            {
              flag: "--agent",
              value: "<agent-id>",
              required: true,
              description: "The agent that produced it.",
            },
            {
              flag: "--work",
              value: "<work-id>",
              required: true,
              description: "The work item it belongs to.",
            },
          ],
          effects:
            "Records a reference to the file and the current Git revision. It needs a readable Git revision.",
        },
      ),
      sub("list", "List every artifact as JSON", "priozar artifact list"),
      sub(
        "show",
        "Print one artifact as JSON",
        "priozar artifact show <artifact-id>",
        {
          arguments: [
            { name: "<artifact-id>", description: "An id from list." },
          ],
        },
      ),
      sub(
        "approve",
        "Record your approval of an artifact",
        "priozar artifact approve <artifact-id> --by <actor>",
        {
          arguments: [
            { name: "<artifact-id>", description: "An id from list." },
          ],
          options: [
            {
              flag: "--by",
              value: "<actor>",
              required: true,
              description: "Who approves it.",
            },
          ],
          effects: "Marks the artifact approved.",
        },
      ),
      sub(
        "supersede",
        "Replace an artifact with a new version",
        "priozar artifact supersede <artifact-id> <json-file>",
        {
          arguments: [
            {
              name: "<artifact-id>",
              description: "The artifact being replaced.",
            },
            JSON_FILE,
          ],
          effects: "Writes the new artifact and marks the old one superseded.",
        },
      ),
    ],
    effects:
      "register, import, approve and supersede write. list and show read.",
  },
  {
    name: "design",
    summary: "Validate, import, list, or show design specifications",
    group: "Planning and design",
    description:
      "Design specifications describe screens, components, tokens, flows, states and responsive behaviour as JSON files, so an AI builds from the approved design. validate checks a file, import and update store it, and check reports which stored specifications are out of date.",
    usage: [
      "priozar design validate <file>",
      "priozar design import <file> [--intent <intent-id>]",
      "priozar design update <file>",
      "priozar design list [--type <type>]",
      "priozar design search <query>",
      "priozar design check [--json]",
      "priozar design show <id>",
    ],
    subcommands: [
      sub(
        "validate",
        "Check a design file without storing it",
        "priozar design validate <file>",
        {
          arguments: [
            {
              name: "<file>",
              description: "A design specification JSON file.",
            },
          ],
        },
      ),
      sub(
        "import",
        "Store a design specification",
        "priozar design import <file> [--intent <intent-id>]",
        {
          arguments: [
            {
              name: "<file>",
              description: "A design specification JSON file.",
            },
          ],
          options: [
            {
              flag: "--intent",
              value: "<intent-id>",
              description:
                "Record that the design derives from a registered intent. The id must be an intent specification.",
            },
          ],
          effects: "Writes the specification under .priozar/.",
        },
      ),
      sub(
        "update",
        "Replace a stored design specification",
        "priozar design update <file>",
        {
          arguments: [
            { name: "<file>", description: "The revised design file." },
          ],
          effects: "Overwrites the stored specification with the same id.",
        },
      ),
      sub(
        "list",
        "List stored designs",
        "priozar design list [--type <type>]",
        {
          options: [
            {
              flag: "--type",
              value: "<type>",
              values: [
                "screen",
                "component",
                "token",
                "flow",
                "state",
                "responsive",
              ],
              description: "Only designs of this type.",
            },
          ],
        },
      ),
      sub("search", "Find designs by text", "priozar design search <query>", {
        arguments: [
          { name: "<query>", description: "Words to search for. Quote them." },
        ],
      }),
      sub(
        "check",
        "Check relationships and whether each design is fresh, stale or unknown",
        "priozar design check [--json]",
        {
          options: [
            { flag: "--json", description: "Print the result as JSON." },
          ],
        },
      ),
      sub("show", "Print one design", "priozar design show <id>", {
        arguments: [{ name: "<id>", description: "A design id, from list." }],
      }),
    ],
    effects: "import and update write. The others read.",
  },
  {
    name: "intent",
    summary: "Assess intent and generate planning artifacts",
    group: "Planning and design",
    description:
      "Turns a written statement of what you want built into an assessment of how ready it is, and the workflow stages the work should go through. With --artifact it also drafts planning documents such as a feature brief or technical plan.",
    usage: [
      "priozar intent assess <json-file> --kind <kind> [--artifact <kind>] [--persist]",
      "priozar intent assess --schema",
      "priozar intent register <json-file>",
    ],
    subcommands: [
      sub(
        "assess",
        "Assess an intent file",
        "priozar intent assess <json-file> --kind <kind> [--artifact <kind>] [--persist]",
        {
          arguments: [JSON_FILE],
          options: [
            {
              flag: "--kind",
              value: "<kind>",
              values: [
                "implementation",
                "research",
                "architecture",
                "design",
                "planning",
                "data",
                "security",
              ],
              required: true,
              description: "The kind of work the intent describes.",
            },
            {
              flag: "--artifact",
              value: "<kind>",
              values: PLANNING_KINDS,
              repeatable: true,
              description: "Also draft this planning document.",
            },
            {
              flag: "--persist",
              description:
                "Save the drafted planning documents. If work is active, also register them as shared artifacts.",
            },
            SCHEMA,
          ],
          examples: [
            "priozar intent assess intent.json --kind implementation --artifact technical-plan --persist",
          ],
          effects:
            "Prints the assessment. With --persist it writes planning documents.",
        },
      ),
      sub(
        "register",
        "Store an intent as a specification",
        "priozar intent register <json-file>",
        {
          arguments: [JSON_FILE],
          effects: "Writes the intent specification under .priozar/.",
        },
      ),
    ],
    effects: "assess reads unless --persist is given. register writes.",
  },
  {
    name: "research",
    summary: "Register research artifacts",
    group: "Planning and design",
    description:
      "Stores a research finding, such as notes on a competitor or a technology, as a specification other commands can find and link.",
    usage: [
      "priozar research register <json-file>",
      "priozar research register --schema",
    ],
    subcommands: [
      sub(
        "register",
        "Store a research specification",
        "priozar research register <json-file>",
        {
          arguments: [JSON_FILE],
          options: [SCHEMA],
          effects: "Writes the research specification under .priozar/.",
        },
      ),
    ],
    effects: "Writes under .priozar/.",
  },
  {
    name: "knowledge",
    summary: "List and show intent and research artifacts",
    group: "Planning and design",
    description:
      "Reads the intent and research specifications you registered, and builds a context packet around one of them.",
    usage: [
      "priozar knowledge list [--type <intent|research>]",
      "priozar knowledge show <id>",
      "priozar knowledge extract <file>",
      "priozar knowledge context <id>",
    ],
    subcommands: [
      sub(
        "list",
        "One line per specification",
        "priozar knowledge list [--type <intent|research>]",
        {
          options: [
            {
              flag: "--type",
              value: "<type>",
              values: ["intent", "research"],
              description: "Only this type.",
            },
          ],
        },
      ),
      sub("show", "Print one specification", "priozar knowledge show <id>", {
        arguments: [{ name: "<id>", description: "An id from list." }],
      }),
      sub(
        "extract",
        "Save knowledge entries extracted from a document",
        "priozar knowledge extract <file>",
        {
          arguments: [
            { name: "<file>", description: "A document inside the project." },
          ],
          effects:
            "Saves the extracted entries in the project's knowledge store and prints them as JSON. It does not change the document.",
        },
      ),
      sub(
        "context",
        "Build a context packet around one specification",
        "priozar knowledge context <id>",
        {
          arguments: [{ name: "<id>", description: "A specification id." }],
        },
      ),
    ],
    effects: "extract writes to the knowledge store. The others only read.",
  },
  {
    name: "planning",
    summary: "Inspect generated planning artifacts and freshness",
    group: "Planning and design",
    description:
      "Works with the planning documents that intent assess drafts: feature briefs, technical plans, design briefs, user stories and acceptance criteria. handoff turns one into a task for an AI to build.",
    usage: [
      "priozar planning list [--source <intent.json>]",
      "priozar planning show <kind> [--source <intent.json>]",
      "priozar planning handoff <kind> --phase <phase-id> --include <pattern>",
    ],
    subcommands: [
      sub(
        "list",
        "List planning documents and whether they are fresh",
        "priozar planning list [--source <intent.json>]",
        {
          options: [
            {
              flag: "--source",
              value: "<intent.json>",
              description:
                "Compare against this intent file, to report stale documents.",
            },
          ],
        },
      ),
      sub(
        "show",
        "Print one planning document",
        "priozar planning show <kind> [--source <intent.json>]",
        {
          arguments: [
            {
              name: "<kind>",
              description: `One of ${PLANNING_KINDS.join(", ")}.`,
            },
          ],
          options: [
            {
              flag: "--source",
              value: "<intent.json>",
              description: "Compare against this intent file.",
            },
          ],
        },
      ),
      sub(
        "handoff",
        "Create a task from a planning document",
        "priozar planning handoff <kind> --phase <phase-id> --include <pattern>",
        {
          arguments: [
            {
              name: "<kind>",
              description: `One of ${PLANNING_KINDS.join(", ")}.`,
            },
          ],
          options: [
            {
              flag: "--phase",
              value: "<phase-id>",
              required: true,
              description: "The phase that will hold the task.",
            },
            {
              flag: "--include",
              value: "<pattern>",
              required: true,
              description: "The file scope of the task.",
            },
          ],
          effects:
            "Writes a planned task to .priozar/state/work.json. The document must exist: run intent assess --persist first.",
        },
      ),
    ],
    effects: "handoff writes a task. list and show read.",
  },
  {
    name: "workflow",
    summary: "Start, inspect, and advance workflow runs",
    group: "Planning and design",
    description:
      "A workflow is an ordered set of stages for one kind of work, such as feature development or a bug fix. start begins a run, advance moves it to the next stage, and handoff stores what one stage passes to the next.",
    usage: [
      "priozar workflow start <id> <kind>",
      "priozar workflow list",
      "priozar workflow show <id>",
      "priozar workflow advance <id> [--skip-optional]",
      "priozar workflow handoff <json-file>",
      "priozar workflow handoff --schema",
    ],
    subcommands: [
      sub(
        "start",
        "Begin a workflow run",
        "priozar workflow start <id> <kind>",
        {
          arguments: [
            { name: "<id>", description: "A name for this run." },
            {
              name: "<kind>",
              description:
                "feature-development, bug-fix, research, design-create, design-critique, architecture-change, data-change, security-change or validation.",
            },
          ],
          effects: "Writes the run and makes sure the agent contract exists.",
        },
      ),
      sub("list", "List every run as JSON", "priozar workflow list"),
      sub("show", "Print one run", "priozar workflow show <id>", {
        arguments: [{ name: "<id>", description: "A run id." }],
      }),
      sub(
        "advance",
        "Move a run to its next stage",
        "priozar workflow advance <id> [--skip-optional]",
        {
          arguments: [{ name: "<id>", description: "A run id." }],
          options: [
            {
              flag: "--skip-optional",
              description: "Skip the next stage if it is optional.",
            },
          ],
          effects: "Updates the run.",
        },
      ),
      sub(
        "handoff",
        "Store the handoff between two stages",
        "priozar workflow handoff <json-file>",
        {
          arguments: [JSON_FILE],
          options: [SCHEMA],
          effects: "Writes the handoff under .priozar/.",
        },
      ),
    ],
    effects: "start, advance and handoff write. list and show read.",
  },
  {
    name: "orchestrate",
    summary: "Coordinate concurrent agent assignments and scoped leases",
    group: "Planning and design",
    description:
      "Lets several AI agents work on one project at once without colliding. plan builds the queue, ready shows what can start, and claim gives one agent an exclusive lease on a file scope, in its own Git worktree. Read-only claims never block writers.",
    usage: [
      "priozar orchestrate plan [json-file]",
      "priozar orchestrate status",
      "priozar orchestrate ready",
      "priozar orchestrate claim <work-id> --agent <id> [--role <role>] [--read-only] [--ttl <minutes>]",
      "priozar orchestrate handoff <assignment-id> <json-file>",
      "priozar orchestrate release <assignment-id>",
      "priozar orchestrate approve <gate-id> [--by <actor>]",
      "priozar orchestrate prioritize <work-id> <0-100>",
      "priozar orchestrate explain <work-id>",
    ],
    subcommands: [
      sub(
        "plan",
        "Build the work queue",
        "priozar orchestrate plan [json-file]",
        {
          arguments: [
            {
              name: "[json-file]",
              optional: true,
              description:
                "An explicit dependency graph. Without it, plan uses the project's incomplete tasks and issues.",
            },
          ],
          options: [SCHEMA],
          effects: "Writes the plan under .priozar/orchestration/.",
        },
      ),
      sub(
        "status",
        "Show plan, assignments and leases",
        "priozar orchestrate status",
      ),
      sub(
        "ready",
        "List work that can start now, in order",
        "priozar orchestrate ready",
        {
          effects:
            "Reads only. Order: human pinning, release impact, downstream unlocks, risk, explicit priority, then age.",
        },
      ),
      sub(
        "claim",
        "Lease a work item for an agent",
        "priozar orchestrate claim <work-id> --agent <id> [--role <role>] [--read-only] [--ttl <minutes>]",
        {
          arguments: [
            { name: "<work-id>", description: "A task or issue id." },
          ],
          options: [
            {
              flag: "--agent",
              value: "<id>",
              required: true,
              description: "The agent taking the work.",
            },
            {
              flag: "--role",
              value: "<role>",
              values: [
                "product",
                "architecture",
                "design",
                "frontend",
                "backend",
                "security",
                "qa",
                "research",
                "general",
              ],
              description:
                "The role the agent plays. It shapes the context it gets.",
            },
            {
              flag: "--read-only",
              description: "Claim for reading only. It does not block writers.",
            },
            {
              flag: "--ttl",
              value: "<minutes>",
              description: "How long the lease lasts.",
            },
          ],
          effects:
            "A write claim takes an exclusive scope lease and an isolated Git worktree, and writes an assignment packet.",
        },
      ),
      sub(
        "handoff",
        "Record an agent's handoff for an assignment",
        "priozar orchestrate handoff <assignment-id> <json-file>",
        {
          arguments: [
            { name: "<assignment-id>", description: "The assignment." },
            JSON_FILE,
          ],
          options: [SCHEMA],
          effects: "Writes the handoff under .priozar/orchestration/.",
        },
      ),
      sub(
        "release",
        "End an assignment and free its lease",
        "priozar orchestrate release <assignment-id>",
        {
          arguments: [
            { name: "<assignment-id>", description: "The assignment." },
          ],
          effects: "Frees the lease.",
        },
      ),
      sub(
        "approve",
        "Approve a human gate",
        "priozar orchestrate approve <gate-id> [--by <actor>]",
        {
          arguments: [
            { name: "<gate-id>", description: "A gate from status." },
          ],
          options: [
            {
              flag: "--by",
              value: "<actor>",
              description: "Who approves. The default is your login name.",
            },
          ],
          effects: "Records the approval.",
        },
      ),
      sub(
        "prioritize",
        "Set a 0 to 100 scheduling priority",
        "priozar orchestrate prioritize <work-id> <0-100>",
        {
          arguments: [
            { name: "<work-id>", description: "A work item in the plan." },
            {
              name: "<0-100>",
              description: "The priority. Higher goes first.",
            },
          ],
          effects:
            "A narrow tiebreaker for work already in the plan. It is separate from strategy assess.",
        },
      ),
      sub(
        "explain",
        "Show why a work item is ordered and claimed as it is",
        "priozar orchestrate explain <work-id>",
        {
          arguments: [{ name: "<work-id>", description: "A work item." }],
          effects:
            "Reads only. Reports whether the assignment context is fresh, stale or unavailable.",
        },
      ),
    ],
    effects:
      "plan, claim, handoff, release, approve and prioritize write under .priozar/orchestration/. status, ready and explain read.",
  },
  {
    name: "learning",
    summary: "Record hypotheses, experiments, and product evidence",
    group: "Strategy and learning",
    description:
      "Keeps the product learning loop: a hypothesis says what you expect and how you will measure it, an experiment tests one or more hypotheses, and evidence records what you found.",
    usage: [
      "priozar learning hypothesis add --statement <text> --expected-outcome <text> --metric <text> --target <text> [--work <work-id>]",
      "priozar learning hypothesis list [--status <status>]",
      "priozar learning hypothesis show <id>",
      "priozar learning hypothesis status <id> --status <status>",
      "priozar learning experiment add --hypothesis <id> [--hypothesis <id> ...] --method <text>",
      "priozar learning experiment list [--status <status>]",
      "priozar learning experiment show <id>",
      "priozar learning experiment complete <id>",
      "priozar learning evidence add --kind <kind> --summary <text> --source <text> [--experiment <id>] [--hypothesis <id>] [--work <work-id>]",
      "priozar learning evidence list [--kind <kind>]",
      "priozar learning evidence show <id>",
    ],
    subcommands: [
      sub(
        "hypothesis",
        "Add, list, show and change hypotheses",
        [
          "priozar learning hypothesis add --statement <text> --expected-outcome <text> --metric <text> --target <text> [--work <work-id>]",
          "priozar learning hypothesis list [--status <status>]",
          "priozar learning hypothesis show <id>",
          "priozar learning hypothesis status <id> --status <status>",
        ].join("\n  "),
        {
          options: [
            {
              flag: "--statement",
              value: "<text>",
              description: "add: what you believe.",
            },
            {
              flag: "--expected-outcome",
              value: "<text>",
              description: "add: what you expect to happen.",
            },
            {
              flag: "--metric",
              value: "<text>",
              description: "add: how you will measure it.",
            },
            {
              flag: "--target",
              value: "<text>",
              description: "add: the value that counts as success.",
            },
            {
              flag: "--work",
              value: "<work-id>",
              description: "add: the work item it relates to.",
            },
            {
              flag: "--status",
              value: "<status>",
              values: HYPOTHESIS_STATUS,
              description: "list: only this status. status: the new status.",
            },
          ],
          effects: "add and status write. list and show read.",
        },
      ),
      sub(
        "experiment",
        "Add, list, show and complete experiments",
        [
          "priozar learning experiment add --hypothesis <id> [--hypothesis <id> ...] --method <text>",
          "priozar learning experiment list [--status <status>]",
          "priozar learning experiment show <id>",
          "priozar learning experiment complete <id>",
        ].join("\n  "),
        {
          options: [
            {
              flag: "--hypothesis",
              value: "<id>",
              repeatable: true,
              description: "add: a hypothesis the experiment tests.",
            },
            {
              flag: "--method",
              value: "<text>",
              description: "add: how the experiment runs.",
            },
            {
              flag: "--status",
              value: "<status>",
              values: EXPERIMENT_STATUS,
              description: "list: only this status.",
            },
          ],
          effects: "add and complete write. list and show read.",
        },
      ),
      sub(
        "evidence",
        "Add, list and show evidence",
        [
          "priozar learning evidence add --kind <kind> --summary <text> --source <text> [--experiment <id>] [--hypothesis <id>] [--work <work-id>]",
          "priozar learning evidence list [--kind <kind>]",
          "priozar learning evidence show <id>",
        ].join("\n  "),
        {
          options: [
            {
              flag: "--kind",
              value: "<kind>",
              values: EVIDENCE_KINDS,
              description: "add: what kind of evidence. list: only this kind.",
            },
            {
              flag: "--summary",
              value: "<text>",
              description: "add: what the evidence says.",
            },
            {
              flag: "--source",
              value: "<text>",
              description: "add: where it came from.",
            },
            {
              flag: "--experiment",
              value: "<id>",
              description: "add: the experiment it belongs to.",
            },
            {
              flag: "--hypothesis",
              value: "<id>",
              description: "add: the hypothesis it bears on.",
            },
            {
              flag: "--work",
              value: "<work-id>",
              description: "add: the work item it relates to.",
            },
          ],
          effects: "add writes. list and show read.",
        },
      ),
    ],
    effects: "add, status and complete write under .priozar/. The others read.",
    notes: ["Each value that starts with -- is read as a switch."],
  },
  {
    name: "schemas",
    summary: "List and inspect JSON input schemas",
    group: "Planning and design",
    description:
      "Shows the JSON Schema for every input file a Priozar command reads, so an AI can write a valid file. The same schemas validate the input at run time.",
    usage: ["priozar schemas list", "priozar schemas show <id>"],
    subcommands: [
      sub("list", "List every schema id", "priozar schemas list"),
      sub(
        "show",
        "Print one schema as JSON Schema",
        "priozar schemas show <id>",
        {
          arguments: [{ name: "<id>", description: "A schema id, from list." }],
        },
      ),
    ],
    effects: "Reads only.",
    notes: [
      "Several commands print their own schema with --schema, such as intent assess --schema.",
    ],
  },
  {
    name: "contract",
    summary: "Generate and validate the agent execution contract",
    group: "Guardrails and quality",
    description:
      "The agent contract states how an AI agent must work in this project: its project root, the validation commands to run, and the guardrails. generate writes it for one agent.",
    usage: [
      "priozar contract generate <agent-id>",
      "priozar contract show",
      "priozar contract validate",
    ],
    subcommands: [
      sub(
        "generate",
        "Write the contract for one agent",
        "priozar contract generate <agent-id>",
        {
          arguments: [
            {
              name: "<agent-id>",
              description: "A supported agent, from priozar agents list.",
            },
          ],
          effects: "Writes agent-contract.json in the state folder.",
        },
      ),
      sub("show", "Print the contract as JSON", "priozar contract show"),
      sub(
        "validate",
        "Check that the contract is valid",
        "priozar contract validate",
      ),
    ],
    effects: "generate writes. show and validate read.",
  },
  {
    name: "bootstrap",
    summary: "Inspect project readiness for structured initialization",
    group: "Planning and design",
    description:
      "Walks a new project from an idea to an approved vision: record discovery answers, generate a vision document, check new ideas against its non-goals, and approve the artifacts that make up the project's foundation.",
    usage: [
      "priozar bootstrap inspect",
      "priozar bootstrap scaffold",
      "priozar bootstrap status",
      "priozar bootstrap gates",
      "priozar bootstrap discovery-questions <json-file>",
      "priozar bootstrap discover <json-file>",
      "priozar bootstrap vision",
      "priozar bootstrap vision-amend <json-file>",
      "priozar bootstrap vision-check <idea>",
      "priozar bootstrap vision-approve <idea>",
      "priozar bootstrap approve <artifact-id> [--evidence <path|workflow-id>]",
    ],
    subcommands: [
      sub(
        "inspect",
        "Report project readiness as JSON",
        "priozar bootstrap inspect",
      ),
      sub(
        "scaffold",
        "Create the bootstrap manifest",
        "priozar bootstrap scaffold",
        {
          effects: "Writes .priozar/bootstrap/manifest.json.",
        },
      ),
      sub(
        "status",
        "Print the manifest, or say it is not scaffolded",
        "priozar bootstrap status",
        {
          effects:
            "Reads only. Before scaffold it exits successfully with status not-scaffolded and the next command.",
        },
      ),
      sub("gates", "Evaluate the bootstrap gates", "priozar bootstrap gates"),
      sub(
        "discovery-questions",
        "List the discovery questions an answer file leaves open",
        "priozar bootstrap discovery-questions <json-file>",
        {
          arguments: [JSON_FILE],
          options: [SCHEMA],
        },
      ),
      sub(
        "discover",
        "Record discovery answers",
        "priozar bootstrap discover <json-file>",
        {
          arguments: [JSON_FILE],
          options: [SCHEMA],
          effects: "Writes .priozar/bootstrap/discovery.json.",
        },
      ),
      sub(
        "vision",
        "Generate VISION.md from approved discovery",
        "priozar bootstrap vision",
        {
          effects:
            "Writes VISION.md. It needs discovery that was recorded as approved.",
        },
      ),
      sub(
        "vision-amend",
        "Append an approved amendment to VISION.md",
        "priozar bootstrap vision-amend <json-file>",
        {
          arguments: [
            {
              name: "<json-file>",
              description: "An approved discovery file with the changes.",
            },
          ],
          effects: "Appends to VISION.md. It needs an existing VISION.md.",
        },
      ),
      sub(
        "vision-check",
        "Check an idea against the vision's non-goals",
        "priozar bootstrap vision-check <idea>",
        {
          arguments: [
            {
              name: "<idea>",
              description: "The idea, in a few words. Quote it.",
            },
          ],
          effects: "Reads VISION.md and prints the result as JSON.",
        },
      ),
      sub(
        "vision-approve",
        "Record your approval of an idea",
        "priozar bootstrap vision-approve <idea>",
        {
          arguments: [
            {
              name: "<idea>",
              description: "The idea, in a few words. Quote it.",
            },
          ],
          effects: "Writes .priozar/bootstrap/vision-approvals.json.",
        },
      ),
      sub(
        "approve",
        "Approve a bootstrap artifact",
        "priozar bootstrap approve <artifact-id> [--evidence <path|workflow-id>]",
        {
          arguments: [
            {
              name: "<artifact-id>",
              description: "An artifact in the manifest.",
            },
          ],
          options: [
            {
              flag: "--evidence",
              value: "<path|workflow-id>",
              description:
                "What shows it is done: a file path, or a completed workflow id. An active workflow run is refused.",
            },
          ],
          effects: "Updates the manifest with the approval time and evidence.",
        },
      ),
    ],
    effects:
      "scaffold, discover, vision, vision-amend, vision-approve and approve write. The others read.",
  },
];
