import type { HelpCommand, HelpOption } from "./types.js";

const JSON_OPTION: HelpOption = {
  flag: "--json",
  description: "Print the result as JSON instead of text.",
};

const PROJECT_PATH = {
  name: "<path|project_name>",
  description:
    "A registered project's path, name or alias, as shown by projects list.",
} as const;

export const INSTALLATION_COMMANDS: readonly HelpCommand[] = [
  {
    name: "attach",
    summary: "Initialize and register a project",
    group: "Projects and installation",
    description:
      "Sets up Priozar in a project folder and registers the project globally, so it appears in projects list and can be reached by name with use. This is the usual way to adopt Priozar. Use init only for a local-only installation.",
    usage: ["priozar attach <path> [--dry-run [--json]]"],
    arguments: [
      { name: "<path>", description: "The project folder, such as $PWD." },
    ],
    options: [
      {
        flag: "--dry-run",
        description:
          "Show what attach would do and any conflicts, without changing anything.",
      },
      {
        flag: "--json",
        description: "With --dry-run, print the plan as JSON.",
      },
    ],
    examples: ['priozar attach "$PWD" --dry-run', 'priozar attach "$PWD"'],
    effects:
      "Creates .priozar/ in the project and adds the project to your global registry. A conflict stops it before anything is written.",
    notes: ["Exit status is a conflict status when attach finds a conflict."],
  },
  {
    name: "detach",
    summary: "Remove a project from the global registry",
    group: "Projects and installation",
    description:
      "Removes a project from your global registry. The project's own .priozar/ folder and files stay where they are.",
    usage: ["priozar detach <path>"],
    arguments: [{ name: "<path>", description: "The project folder." }],
    examples: ['priozar detach "$PWD"'],
    effects: "Edits the global registry only.",
  },
  {
    name: "use",
    summary: "Run a command against a registered project name",
    group: "Projects and installation",
    description:
      "Runs any Priozar command in a registered project without changing directory. It is the same as passing --project <path> for the project with that name.",
    usage: ["priozar use <project-name> <command> [arguments]"],
    arguments: [
      {
        name: "<project-name>",
        description: "The project's name, as shown by projects list.",
      },
      {
        name: "<command>",
        description: "Any Priozar command and its arguments.",
      },
    ],
    examples: ["priozar use my-app status"],
    effects: "Whatever the command you run does, in that project.",
    notes: [
      "The name must match exactly one registered project.",
      "Only a help switch directly after use shows this page. After the project name, a help switch asks for help on the command that follows.",
      "Every command also accepts --project <path> to run in another folder.",
    ],
    helpOnlyFirst: true,
  },
  {
    name: "projects",
    summary: "List and register globally known projects",
    group: "Projects and installation",
    description:
      "Manages your global list of Priozar projects: what is registered, where it lives, how big its storage is, and its lifecycle. With no subcommand it lists the projects. Put --json and --planned last, as in the usage lines.",
    usage: [
      "priozar projects [list [--json]]",
      "priozar projects show <path|project_name> [--json]",
      "priozar projects register <path>",
      "priozar projects update <path> [--name <name>] [--alias <alias>] [--lifecycle <state>] [--retention-days <n>]",
      "priozar projects archive <path>",
      "priozar projects restore <path>",
      "priozar projects relocate <path|project_name> <new-path> [--planned]",
      "priozar projects move <path|project_name> <new-path> [--planned]",
      "priozar projects storage <path> [--json]",
      "priozar projects global-storage <path> [--json]",
      "priozar projects global-export <path> [--json]",
      "priozar projects global-import <path> <bundle> [--json]",
      "priozar projects prune [--dry-run]",
    ],
    subcommands: [
      {
        name: "list",
        summary: "List registered projects",
        usage: "priozar projects list [--json]",
        options: [JSON_OPTION],
        effects: "Reads the global registry only.",
      },
      {
        name: "show",
        summary: "Show one project: files, work, decisions and metadata",
        usage: "priozar projects show <path|project_name> [--json]",
        arguments: [PROJECT_PATH],
        options: [JSON_OPTION],
        effects: "Reads the registry and the project. Changes nothing.",
      },
      {
        name: "register",
        summary: "Add a project to the registry",
        usage: "priozar projects register <path>",
        arguments: [{ name: "<path>", description: "The project folder." }],
        effects:
          "Edits the global registry only. attach also initializes the project.",
      },
      {
        name: "update",
        summary: "Change a project's name, aliases, lifecycle or retention",
        usage:
          "priozar projects update <path> [--name <name>] [--alias <alias>] [--lifecycle <state>] [--retention-days <n>]",
        arguments: [{ name: "<path>", description: "The project folder." }],
        options: [
          {
            flag: "--name",
            value: "<name>",
            description: "The name use and projects show look up.",
          },
          {
            flag: "--alias",
            value: "<alias>",
            repeatable: true,
            description: "An extra name for the project.",
          },
          {
            flag: "--lifecycle",
            value: "<state>",
            values: ["active", "paused", "archived", "inaccessible"],
            description:
              "Anything but active blocks commands that change the project when you reach it with use or --project. Read-only commands still run.",
          },
          {
            flag: "--retention-days",
            value: "<n>",
            description: "How long to keep its global storage, from 1 to 3650.",
          },
        ],
        examples: ["priozar projects update $PWD --name my-app --alias app"],
        effects:
          "Edits the project's metadata in the global registry. Give at least one switch.",
      },
      {
        name: "archive",
        summary: "Mark a project archived",
        usage: "priozar projects archive <path>",
        arguments: [{ name: "<path>", description: "The project folder." }],
        effects:
          "Sets the lifecycle to archived. Commands that change the project are then blocked when you reach it with use or --project.",
      },
      {
        name: "restore",
        summary: "Mark an archived project active again",
        usage: "priozar projects restore <path>",
        arguments: [{ name: "<path>", description: "The project folder." }],
        effects: "Sets the lifecycle to active.",
      },
      {
        name: "relocate",
        summary: "Update the registry after moving a project folder",
        usage:
          "priozar projects relocate <path|project_name> <new-path> [--planned]",
        arguments: [
          PROJECT_PATH,
          { name: "<new-path>", description: "Where the project now lives." },
        ],
        options: [
          {
            flag: "--planned",
            description:
              "Record the intended destination before you move the folder. Run the command again, without it, after moving.",
          },
        ],
        effects:
          "Updates the registry path, moves the project's global storage, and repairs the project root in the agent contract if there is one. It does not move your folder.",
      },
      {
        name: "move",
        summary: "The same as relocate",
        usage:
          "priozar projects move <path|project_name> <new-path> [--planned]",
        arguments: [
          PROJECT_PATH,
          { name: "<new-path>", description: "Where the project now lives." },
        ],
        options: [
          {
            flag: "--planned",
            description:
              "Record the intended destination before you move the folder.",
          },
        ],
        effects: "See relocate.",
      },
      {
        name: "storage",
        summary: "Show how much space a project's global storage uses",
        usage: "priozar projects storage <path> [--json]",
        arguments: [{ name: "<path>", description: "The project folder." }],
        options: [JSON_OPTION],
        effects: "Reads only.",
      },
      {
        name: "global-storage",
        summary: "Show global storage use per tier",
        usage: "priozar projects global-storage <path> [--json]",
        arguments: [{ name: "<path>", description: "The project folder." }],
        options: [JSON_OPTION],
        effects: "Reads only.",
      },
      {
        name: "global-export",
        summary: "Print a project's global storage as a JSON bundle",
        usage: "priozar projects global-export <path> [--json]",
        arguments: [{ name: "<path>", description: "The project folder." }],
        effects: "Reads only. The bundle is always printed as JSON.",
      },
      {
        name: "global-import",
        summary: "Load a bundle made by global-export",
        usage: "priozar projects global-import <path> <bundle> [--json]",
        arguments: [
          { name: "<path>", description: "The project folder." },
          {
            name: "<bundle>",
            description: "The JSON file from global-export.",
          },
        ],
        options: [
          {
            flag: "--json",
            description: "Print the imported manifest as JSON.",
          },
        ],
        effects: "Writes the bundle into the project's global storage.",
      },
      {
        name: "prune",
        summary: "Remove registered projects whose folders are gone",
        usage: "priozar projects prune [--dry-run]",
        options: [
          {
            flag: "--dry-run",
            description: "Only count the inaccessible projects.",
          },
        ],
        effects: "Edits the global registry. It never deletes project files.",
      },
    ],
    effects:
      "Most subcommands read or edit the global registry. None change a project's own files.",
  },
  {
    name: "agents",
    summary: "List supported agent adapters and capabilities",
    group: "Projects and installation",
    description:
      "Lists the AI coding agents Priozar can set up, with how each one is set up, how it receives context, and whether its edit guardrail is hard or advisory.",
    usage: ["priozar agents list"],
    subcommands: [
      {
        name: "list",
        summary: "One line per agent adapter",
        usage: "priozar agents list",
        effects:
          "Records the capabilities in the global registry. Changes no project.",
      },
    ],
    effects: "Records adapter capabilities in the global registry.",
  },
  {
    name: "assets",
    summary: "List global templates and doctrines",
    group: "Projects and installation",
    description:
      "Lists the templates and doctrines kept in your global Priozar folder, which projects can draw on.",
    usage: ["priozar assets list templates|doctrines"],
    subcommands: [
      {
        name: "list",
        summary: "List one kind of asset",
        usage: "priozar assets list templates|doctrines",
        arguments: [
          { name: "templates|doctrines", description: "Which assets to list." },
        ],
        effects: "Reads only.",
      },
    ],
    effects: "Reads only.",
  },
  {
    name: "migrate",
    summary: "Back up and migrate a legacy Priozar installation",
    group: "Projects and installation",
    description:
      "Moves a project that still uses the older AutoForge layout onto the current state model, with a full backup first. Run migrate, then migrate brand, which moves the state folder to .priozar/. Always preview with --dry-run.",
    usage: [
      "priozar migrate [--dry-run] [--json]",
      "priozar migrate brand [--dry-run] [--json]",
    ],
    subcommands: [
      {
        name: "brand",
        summary: "Move .autoforge/ to .priozar/",
        usage: "priozar migrate brand [--dry-run] [--json]",
        options: [
          {
            flag: "--dry-run",
            description: "Show the plan without changing anything.",
          },
          JSON_OPTION,
        ],
        effects:
          "Keeps a backup in .autoforge.backup-<id>/ and moves the state to .priozar/.",
      },
    ],
    options: [
      {
        flag: "--dry-run",
        description: "Show the plan without changing anything.",
      },
      JSON_OPTION,
    ],
    examples: [
      "priozar migrate --dry-run",
      "priozar migrate",
      "priozar migrate brand --dry-run",
      "priozar migrate brand",
    ],
    effects:
      "Rewrites the project's state folder, after saving a full backup beside it. With --dry-run it changes nothing.",
    notes: [
      "A folder named autoforge/ without the AutoForge package file is left alone.",
    ],
  },
  {
    name: "update",
    summary: "Check, preview, or apply a global Priozar update",
    group: "Projects and installation",
    description:
      "For an npm install, looks up the latest Priozar version on npm and installs exactly that version. A standalone executable is not changed: the command says where to download the latest release. Check the result with priozar version and priozar doctor, then run priozar upgrade to see what the new release asks of your project.",
    usage: ["priozar update"],
    examples: ["priozar update"],
    effects:
      "For an npm install, runs npm install for the latest @cojacklabs/priozar, with --global for a global install. A standalone executable installs nothing. It does not change any project.",
    notes: [
      "It takes no arguments.",
      "An npm install needs npm and network access.",
      "A standalone executable exits with an error after printing where to download.",
    ],
  },
  {
    name: "upgrade",
    summary: "List what an existing project does to take the installed release",
    group: "Projects and installation",
    description:
      "Lists the actions each Priozar release since the version this project last reviewed asks you to take, required ones first. It never runs them. An agent applies the required ones after you approve.",
    usage: [
      "priozar upgrade [--from <version>] [--json]",
      "priozar upgrade --acknowledge",
    ],
    options: [
      {
        flag: "--from",
        value: "<version>",
        description:
          "List every release after this version, instead of since the last review.",
      },
      JSON_OPTION,
      {
        flag: "--acknowledge",
        description:
          "Record that the installed version has been reviewed. It cannot be combined with --from or --json.",
      },
    ],
    examples: [
      "priozar upgrade",
      "priozar upgrade --from 0.2.0",
      "priozar upgrade --acknowledge",
    ],
    effects:
      "Reads the release notes. Only --acknowledge writes: it records the reviewed version in .priozar/upgrade.json.",
  },
  {
    name: "changelog",
    summary:
      "Compile documented bugfix and feature-note decisions into CHANGELOG.md",
    group: "Projects and installation",
    description:
      "Two jobs. With a version, --all or nothing it prints Priozar's own release notes, the same as priozar.sh/changelog. With compile it writes your project's decisions into its own CHANGELOG.md.",
    usage: [
      "priozar changelog [<version>] [--all] [--json]",
      "priozar changelog compile [--since <git-tag>]",
    ],
    subcommands: [
      {
        name: "compile",
        summary: "Write your project's decisions into CHANGELOG.md",
        usage: "priozar changelog compile [--since <git-tag>]",
        options: [
          {
            flag: "--since",
            value: "<git-tag>",
            description:
              "Include decisions made after this tag. The default is the latest tag.",
          },
        ],
        effects:
          "Updates CHANGELOG.md with bugfix and feature-note decisions. It fails if the project has no CHANGELOG.md.",
      },
    ],
    arguments: [
      {
        name: "<version>",
        optional: true,
        description: "One release, such as 0.3.5. The default is the latest.",
      },
    ],
    options: [
      {
        flag: "--all",
        description:
          "Every release, newest first. It cannot be combined with a version.",
      },
      JSON_OPTION,
    ],
    examples: [
      "priozar changelog",
      "priozar changelog 0.3.5",
      "priozar changelog --all --json",
    ],
    effects:
      "Printing release notes reads only. compile writes the project's CHANGELOG.md.",
  },
  {
    name: "mcp",
    summary: "Run the local MCP server for this project over stdio",
    group: "Projects and installation",
    description:
      "Starts the local MCP server so an AI client can use Priozar's project tools: status, add and start work, check a path, run the quality gate, record decisions, recap and build context. It talks over standard input and output, so start it from the client's configuration, not by hand.",
    usage: [
      "priozar mcp [--project <directory>]",
      "priozar mcp --version",
      "priozar mcp --verify",
    ],
    options: [
      {
        flag: "--version",
        description: "Print the local MCP build version and exit.",
      },
      {
        flag: "--verify",
        description:
          "Check this build and discover its local tools in memory without running project operations.",
      },
      {
        flag: "--project",
        value: "<directory>",
        description:
          "The project the server works on. The default is the folder it starts in. Give it when a desktop app starts the server elsewhere.",
      },
    ],
    effects:
      "Serves tools that can change the project, such as starting and finishing work and recording decisions, whenever the client calls them.",
    notes: [
      "Both diagnostic flags exit without starting a stdio server or changing the project. Check priozar_about separately in the connected client.",
      "In a linked git worktree with no Priozar state, the tools name the main checkout to use.",
    ],
  },
  {
    name: "credentials",
    summary: "Manage local Agent provider credentials",
    group: "Projects and installation",
    description:
      "Stores, checks and removes the API key the separate Priozar Agent uses. Core never reads the key itself: it passes the command to the Agent.",
    usage: [
      "priozar credentials set openai",
      "priozar credentials status openai",
      "priozar credentials delete openai",
    ],
    subcommands: [
      {
        name: "set",
        summary: "Store the key",
        usage: "priozar credentials set openai",
        effects: "Asks the Agent to save the key on this computer.",
      },
      {
        name: "status",
        summary: "Say whether a key is stored",
        usage: "priozar credentials status openai",
        effects: "Reads only.",
      },
      {
        name: "delete",
        summary: "Remove the stored key",
        usage: "priozar credentials delete openai",
        effects: "Deletes the key from this computer.",
      },
    ],
    effects: "Handled by the Priozar Agent, not by Core.",
    notes: [
      "It needs @cojacklabs/priozar-agent. Without it the command says to install it.",
    ],
  },
  {
    name: "twin",
    summary: "Generate and query the project digital twin",
    group: "Planning and design",
    description:
      "The digital twin is one graph of the project: work, decisions, evidence, strategy, governance, domain, specifications and trace links. generate builds it from the project's state, and show and query read it.",
    usage: [
      "priozar twin generate [--json]",
      "priozar twin show [--json]",
      "priozar twin query [--type <type>] [--relationship <name>] [--depth <n>] [--limit <n>] [--json]",
    ],
    subcommands: [
      {
        name: "generate",
        summary: "Rebuild the twin from the project's state",
        usage: "priozar twin generate [--json]",
        options: [JSON_OPTION],
        effects: "Writes the twin projection under .priozar/.",
      },
      {
        name: "show",
        summary: "Print the generated twin",
        usage: "priozar twin show [--json]",
        options: [JSON_OPTION],
        effects: "Reads only. Run generate first.",
      },
      {
        name: "query",
        summary: "Select nodes and edges from the twin",
        usage:
          "priozar twin query [--type <type>] [--relationship <name>] [--depth <n>] [--limit <n>] [--json]",
        options: [
          {
            flag: "--type",
            value: "<type>",
            repeatable: true,
            description:
              "Only nodes of this type, such as constitution, domain, strategy or validation-evidence.",
          },
          {
            flag: "--relationship",
            value: "<name>",
            description:
              "Only edges with this relationship, such as implements. Trace links appear only as edges.",
          },
          {
            flag: "--depth",
            value: "<n>",
            description: "How many edges to follow from the matches.",
          },
          {
            flag: "--limit",
            value: "<n>",
            description: "Return at most this many results.",
          },
          JSON_OPTION,
        ],
        effects: "Reads only. Run generate first.",
      },
    ],
    effects: "generate writes the twin. The others only read.",
  },
  {
    name: "tui",
    summary: "Deprecated compatibility alias for status",
    group: "Work lifecycle",
    description:
      "tui no longer starts an interactive screen. It prints the same output as status and a deprecation notice. Use status instead. Interactive use moves to the separate Priozar Agent.",
    usage: ["priozar tui [--snapshot] [--view <view>] [--no-color]"],
    options: [
      {
        flag: "--snapshot",
        description: "Print the legacy snapshot heading, for old automation.",
      },
      {
        flag: "--view",
        value: "<view>",
        description:
          "An old view name. It maps onto status: work, active-work, features, issues and tasks show the work view, next shows the next view, and every other legacy name (dashboard, decisions, context, specifications, doctrines, agents, health, summary) shows the summary.",
      },
      {
        flag: "--no-color",
        description: "Kept for old automation. It has no effect.",
      },
    ],
    effects: "Reads project state. Changes nothing.",
    notes: ["Deprecated. Run priozar status instead."],
  },
  {
    name: "version",
    summary: "Show the installed Priozar version",
    group: "Projects and installation",
    description: "Prints the installed Priozar version.",
    usage: ["priozar version", "priozar --version", "priozar -v"],
    examples: ["priozar version"],
    effects: "Reads only.",
    notes: ["It takes no arguments."],
  },
  {
    name: "help",
    summary: "Show this command reference",
    group: "Projects and installation",
    description:
      "Shows help. Every command also answers --help. With a command name it shows that command's help, and with a subcommand too, that subcommand's.",
    usage: [
      "priozar help",
      "priozar help <command> [<subcommand>]",
      "priozar help --all",
      "priozar <command> [<subcommand>] --help",
    ],
    arguments: [
      {
        name: "<command>",
        optional: true,
        description: "A command, such as status.",
      },
      {
        name: "<subcommand>",
        optional: true,
        description: "A subcommand, such as assess.",
      },
    ],
    options: [
      {
        flag: "--all",
        description: "Print the complete command reference in one page.",
      },
    ],
    examples: [
      "priozar help strategy",
      "priozar help strategy assess",
      "priozar help --all",
    ],
    effects: "Reads only.",
  },
];
