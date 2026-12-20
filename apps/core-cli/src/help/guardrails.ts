import type { HelpCommand, HelpOption } from "./types.js";

const JSON_OPTION: HelpOption = {
  flag: "--json",
  description: "Print the result as JSON instead of text.",
};

export const GUARDRAIL_COMMANDS: readonly HelpCommand[] = [
  {
    name: "check",
    summary: "Evaluate work, session, context, and edit guardrails",
    group: "Guardrails and quality",
    description:
      "Checks that the active work, its session and its context packet are in order, and that an edit to a file stays inside the work's scope. Agent hooks call it before every edit. You can also run it by hand.",
    usage: [
      "priozar check [--path <file>] [--agent <id>]",
      "priozar check --refresh [--path <file>] [--agent <id>]",
      "priozar check --repair [--refresh]",
      "priozar check --install --agent <id>",
      "priozar check --hook claude",
    ],
    options: [
      {
        flag: "--path",
        value: "<file>",
        description:
          "Check whether an edit to this file is allowed by the active work's scope.",
      },
      {
        flag: "--agent",
        value: "<id>",
        description:
          "The agent making the edit, such as claude. Decides whether the check is hard or advisory.",
      },
      {
        flag: "--refresh",
        description:
          "Rebuild the context packet for the active work before checking. Needs healthy active work.",
      },
      {
        flag: "--repair",
        description:
          "Recover missing or damaged local state files before checking.",
      },
      {
        flag: "--install",
        description:
          "Set up the agent's edit hook in this project, for example .claude/settings.json. Needs --agent.",
      },
      {
        flag: "--hook",
        value: "<adapter>",
        values: ["claude"],
        description:
          "Run as an agent hook: read the tool call JSON from standard input. It cannot be combined with other switches.",
      },
    ],
    examples: [
      "priozar check --path src/memory/store.ts",
      "priozar check --install --agent claude",
    ],
    effects:
      "Reads state and prints a PASS or FAIL report. --refresh rewrites the context packet, --repair recreates local state files, and --install writes the agent's hook settings.",
    notes: [
      "Exit status 0 when allowed, an invalid-state status when a guardrail fails, and 2 for a usage error.",
      "Each switch may be given once.",
    ],
  },
  {
    name: "gate",
    summary: "Run retained quality and security checks",
    group: "Guardrails and quality",
    description:
      "Runs the quality gate on the files that changed: a secret scan, structured-file syntax, comment governance (every TODO or FIXME needs a task or issue reference), binary files and any commands the project configured. Each result is kept as validation evidence.",
    usage: [
      "priozar gate check [--path <file>] [--files <file,file>] [--json]",
    ],
    subcommands: [
      {
        name: "check",
        summary: "Run the quality gate",
        usage:
          "priozar gate check [--path <file>] [--files <file,file>] [--json]",
        options: [
          {
            flag: "--path",
            value: "<file>",
            repeatable: true,
            description: "Check this file even if it did not change.",
          },
          {
            flag: "--files",
            value: "<file,file>",
            description:
              "Check these files, given as a comma-separated list. Use it in a project that is not in Git.",
          },
          JSON_OPTION,
        ],
        examples: [
          "priozar gate check",
          "priozar gate check --path src/memory/store.ts --json",
        ],
        effects:
          "Reads the files and records the results as validation evidence under .priozar/.",
      },
    ],
    effects: "Records validation evidence. It never changes your files.",
    notes: [
      "With active work, it inspects the tracked and untracked Git changes that match the work's scope.",
      "A found secret is reported with its file and line, never its value.",
      "Exit status 0 when every check passes or warns, an invalid-state status when one fails.",
    ],
  },
  {
    name: "init",
    summary: "Initialize Priozar in the current project",
    group: "Projects and installation",
    description:
      "Creates the .priozar/ folder with Priozar's configuration and state files in the current project. It does not register the project globally. Use attach for a persistent project, and init only for a deliberately local-only installation.",
    usage: ["priozar init"],
    examples: ["priozar init"],
    effects: "Creates .priozar/ in the project root. It is safe to run again.",
    notes: ["It takes no arguments."],
  },
  {
    name: "profile",
    summary: "Set your standards and adopt them in a project",
    group: "Guardrails and quality",
    description:
      "A profile states your branch rules, stack choices and ask-first items once, in your home folder. A project adopts a copy of it, commits that copy, and is checked against it with audit. Changes to a profile are proposed in a file and approved by you in a terminal.",
    usage: [
      "priozar profile init",
      "priozar profile show",
      "priozar profile propose <file>",
      "priozar profile approve",
      "priozar profile apply [--mode <strict|legacy>] [--mobile|--no-mobile] [--payments|--no-payments]",
      "priozar profile except <rule-id> --reason <text>",
      "priozar profile except approve <rule-id>",
      "priozar profile mode <strict|legacy>",
    ],
    subcommands: [
      {
        name: "init",
        summary: "Create an empty profile",
        usage: "priozar profile init",
        effects: "Creates version 1 of your profile in your home folder.",
      },
      {
        name: "show",
        summary: "Print your profile as JSON",
        usage: "priozar profile show",
        effects: "Reads only. Fails if you have no profile.",
      },
      {
        name: "propose",
        summary: "Suggest rules from a JSON file",
        usage: "priozar profile propose <file>",
        arguments: [
          {
            name: "<file>",
            description:
              "A JSON file with rules and askFirst, as described in the CLI reference.",
          },
        ],
        effects: "Saves the proposal. Nothing applies until you approve it.",
      },
      {
        name: "approve",
        summary: "Approve the proposed change, in a terminal",
        usage: "priozar profile approve",
        effects:
          "Prints the proposal and asks you to confirm. On yes, writes a new profile version.",
      },
      {
        name: "apply",
        summary: "Adopt your profile in the current project",
        usage:
          "priozar profile apply [--mode <strict|legacy>] [--mobile|--no-mobile] [--payments|--no-payments]",
        options: [
          {
            flag: "--mode",
            value: "<mode>",
            values: ["strict", "legacy"],
            description:
              "legacy only warns. strict fails the gate and stops done while a must rule is broken. Without it, a terminal asks you.",
          },
          {
            flag: "--mobile",
            description: "The project is a mobile app, so mobile rules apply.",
          },
          {
            flag: "--no-mobile",
            description: "The project is not a mobile app.",
          },
          {
            flag: "--payments",
            description: "The project takes payments, so payment rules apply.",
          },
          {
            flag: "--no-payments",
            description: "The project takes no payments.",
          },
        ],
        examples: ["priozar profile apply --mode strict --payments"],
        effects:
          "Writes the project's copy of the profile. Reapplying an older profile, or one that drops or changes a rule, needs your confirmation in a terminal.",
      },
      {
        name: "except",
        summary: "Skip one rule, with a reason",
        usage:
          "priozar profile except <rule-id> --reason <text>  |  priozar profile except approve <rule-id>",
        arguments: [
          {
            name: "<rule-id>",
            description: "The rule to skip, such as stack.auth.",
          },
        ],
        options: [
          {
            flag: "--reason",
            value: "<text>",
            required: true,
            description: "Why the rule should not apply here.",
          },
        ],
        effects:
          "Proposes the exception. You approve it yourself, in a terminal, with except approve <rule-id>.",
      },
      {
        name: "mode",
        summary: "Change the project's mode",
        usage: "priozar profile mode <strict|legacy>",
        arguments: [{ name: "<strict|legacy>", description: "The new mode." }],
        effects:
          "Updates the project's profile. Needs a profile applied first.",
      },
    ],
    effects:
      "init, propose, approve and show use your profile in your home folder. apply, except and mode change the project's copy.",
    notes: [
      "The confirmation is a guardrail, not a lock: an agent with shell access can edit the files, and Git shows the change to the project copy.",
    ],
  },
  {
    name: "audit",
    summary: "Check the project against its adopted profile",
    group: "Guardrails and quality",
    description:
      "Checks each rule of the project's adopted profile and reports PASS, FAIL or not verified, with the reason. A dependency check shows that a package is declared, not that it works.",
    usage: ["priozar audit [--json]"],
    options: [JSON_OPTION],
    examples: ["priozar audit"],
    effects: "Reads the profile and the project's manifests. Changes nothing.",
    notes: [
      "Fails with a not-found status when the project has no profile. Run profile apply first.",
    ],
  },
  {
    name: "evidence",
    summary: "Inspect persisted validation evidence and readiness",
    group: "Guardrails and quality",
    description:
      "Shows the results that gate check recorded. list shows every result as audit history. summary shows what currently counts toward readiness: the latest conclusive required result for each gate, any blockers, and which result replaced which.",
    usage: [
      "priozar evidence list [--json]",
      "priozar evidence summary [--json]",
    ],
    subcommands: [
      {
        name: "list",
        summary: "Every recorded gate result, as history",
        usage: "priozar evidence list [--json]",
        options: [JSON_OPTION],
        effects: "Reads only.",
      },
      {
        name: "summary",
        summary: "What counts toward readiness now, and what blocks it",
        usage: "priozar evidence summary [--json]",
        options: [JSON_OPTION],
        effects: "Reads only.",
      },
    ],
    effects: "Reads only.",
  },
  {
    name: "trace",
    summary: "Record and inspect traceability links and impact",
    group: "Guardrails and quality",
    description:
      "Records links between project artifacts, such as a requirement and the work that delivers it, and shows what a change would touch. Use it to answer what is affected if this changes.",
    usage: [
      "priozar trace add <source> <relationship> <target>",
      "priozar trace list",
      "priozar trace check",
      "priozar trace impact <artifact> [--depth <n>] [--direction <forward|reverse|both>]",
    ],
    subcommands: [
      {
        name: "add",
        summary: "Record a link between two artifacts",
        usage: "priozar trace add <source> <relationship> <target>",
        arguments: [
          {
            name: "<source>",
            description: "The artifact the link starts from.",
          },
          {
            name: "<relationship>",
            description:
              "A lowercase word such as implements or verifies. Use letters, digits and hyphens, up to 80 characters.",
          },
          { name: "<target>", description: "The artifact the link points to." },
        ],
        effects: "Writes the link to the project's traceability graph.",
      },
      {
        name: "list",
        summary: "Show every recorded link",
        usage: "priozar trace list",
        effects: "Reads only.",
      },
      {
        name: "check",
        summary: "Check that every linked specification exists",
        usage: "priozar trace check",
        effects:
          "Reads only. Exit status is an invalid-state status when a link names a specification that is not registered.",
      },
      {
        name: "impact",
        summary: "Show what an artifact connects to",
        usage:
          "priozar trace impact <artifact> [--depth <n>] [--direction <forward|reverse|both>]",
        arguments: [
          { name: "<artifact>", description: "The artifact to start from." },
        ],
        options: [
          {
            flag: "--depth",
            value: "<n>",
            description: "How many links to follow. The default is 3.",
          },
          {
            flag: "--direction",
            value: "<direction>",
            values: ["forward", "reverse", "both"],
            description:
              "forward follows links away from the artifact, reverse follows links toward it. The default is both.",
          },
        ],
        effects: "Reads only.",
      },
    ],
    effects: "add writes a link. The others only read.",
  },
  {
    name: "constitution",
    summary: "Manage project constitution rules and governance checks",
    group: "Guardrails and quality",
    description:
      "A constitution is the project's short list of rules that protect approved intent, each with a strength (MUST, MUST_NOT, SHOULD or SHOULD_NOT) and an enforcement (advisory, managed or hard). check tests an objective against them before you start work.",
    usage: [
      "priozar constitution init",
      "priozar constitution list",
      "priozar constitution show <id>",
      "priozar constitution check <objective>",
    ],
    subcommands: [
      {
        name: "init",
        summary: "Create the default constitution",
        usage: "priozar constitution init",
        effects:
          "Writes a constitution with one rule, no silent drift. It overwrites an existing constitution.",
      },
      {
        name: "list",
        summary: "One line per rule: id, enforcement and title",
        usage: "priozar constitution list",
        effects: "Reads only. Needs init first.",
      },
      {
        name: "show",
        summary: "Print one rule as JSON",
        usage: "priozar constitution show <id>",
        arguments: [{ name: "<id>", description: "The rule id, from list." }],
        effects: "Reads only. Fails with a not-found status for an unknown id.",
      },
      {
        name: "check",
        summary: "Test an objective against the rules",
        usage: "priozar constitution check <objective>",
        arguments: [
          {
            name: "<objective>",
            description: "What you plan to do, in a few words. Quote it.",
          },
        ],
        effects:
          "Reads only. Prints each rule's evaluation as JSON. Exits with a conflict status when a rule blocks the objective.",
      },
    ],
    effects: "init writes the constitution. The others only read.",
  },
  {
    name: "domain",
    summary: "Manage domain concepts and domain checks",
    group: "Guardrails and quality",
    description:
      "The domain artifact records the project's concepts, their relationships and the invariants that must stay true. check evaluates the invariants.",
    usage: [
      "priozar domain init",
      "priozar domain list",
      "priozar domain show <id>",
      "priozar domain check",
    ],
    subcommands: [
      {
        name: "init",
        summary: "Create an empty domain artifact",
        usage: "priozar domain init",
        effects:
          "Writes an empty domain artifact. It overwrites an existing one.",
      },
      {
        name: "list",
        summary: "One line per concept: id and name",
        usage: "priozar domain list",
        effects: "Reads only. Needs init first.",
      },
      {
        name: "show",
        summary: "Print one concept as JSON",
        usage: "priozar domain show <id>",
        arguments: [
          { name: "<id>", description: "The concept id, from list." },
        ],
        effects: "Reads only. Fails with a not-found status for an unknown id.",
      },
      {
        name: "check",
        summary: "Evaluate the domain invariants",
        usage: "priozar domain check",
        effects:
          "Reads only. Prints each evaluation as JSON. Exits with a conflict status when an invariant is violated.",
      },
    ],
    effects: "init writes the domain artifact. The others only read.",
  },
  {
    name: "doctrine",
    summary: "List doctrines or show doctrine guidance",
    group: "Guardrails and quality",
    description:
      "Doctrines are short guidance documents that Priozar selects for a work session, by keywords, work kind, scope tags and paths. With no name it lists them. With a name it prints the doctrine and when it applies.",
    usage: ["priozar doctrine", "priozar doctrine <name>"],
    arguments: [
      {
        name: "<name>",
        optional: true,
        description: "A doctrine name or id, from the list.",
      },
    ],
    examples: ["priozar doctrine", "priozar doctrine <name>"],
    effects: "Reads only.",
    notes: ["An unknown name exits with status 2."],
  },
];
