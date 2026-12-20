import rootPackage from "../../../../package.json";

export const SITE_URL = "https://priozar.sh";
/** A staging build sets MCP_PUBLIC_URL; production uses the default. */
export const MCP_URL: string =
  process.env["MCP_PUBLIC_URL"] || "https://mcp.priozar.sh/mcp";
/** Keep the setup journey on beta without changing canonical SEO URLs. */
export const GUIDE_URL =
  MCP_URL === "https://beta.priozar.sh/mcp"
    ? "https://beta.priozar.sh"
    : SITE_URL;
export const REPO_URL = "https://github.com/cojacklabs/priozar";

/** The company credit in the footer, on every build. */
export const COMPANY_URL = "https://cojacklabs.com";

/** The version published to npm as @cojacklabs/priozar. */
export const VERSION: string = rootPackage.version;

/**
 * What the footer shows for the version. A beta or staging build also shows the
 * short commit it was built from, such as "v0.3.0 (abc1234)". Production, and
 * any build that does not know its environment or commit, shows the version
 * alone.
 */
export function versionLabel(
  version: string,
  environment: string | undefined,
  commit: string | undefined,
): string {
  const short = (commit ?? "").trim().slice(0, 7).toLowerCase();
  const beta = !!environment && environment.toLowerCase() !== "production";
  return beta && /^[0-9a-f]{7}$/.test(short)
    ? `v${version} (${short})`
    : `v${version}`;
}

/** The label for this build. Railway sets both values on the beta deployment. */
export const VERSION_LABEL: string = versionLabel(
  VERSION,
  process.env["RAILWAY_ENVIRONMENT_NAME"],
  process.env["RAILWAY_GIT_COMMIT_SHA"],
);

/** The changelog page anchor of a release, such as "v0-3-0" for 0.3.0. */
export const versionAnchor = (version: string): string =>
  `v${version.replaceAll(".", "-")}`;

/** Starts the local MCP server, which runs a project on the user's machine. */
export const LOCAL_MCP_COMMAND = "npx -y @cojacklabs/priozar mcp";

export const SETUP_COMMANDS: string[] = [
  "npm install -g @cojacklabs/priozar",
  'priozar attach "$PWD"',
  "priozar recap",
];

export interface Choice {
  id: "full" | "no-install";
  title: string;
  gets: string;
  steps: { label: string; command: string }[];
  note?: string;
}

/** The two ways to run Priozar on a project. A user needs only one. */
export const CHOICES: readonly Choice[] = [
  {
    id: "full",
    title: "Full setup: install the CLI (recommended for coding agents)",
    gets: "You get every command, and in Claude Code, edits outside the active task are blocked.",
    steps: [
      { label: "Install once per machine", command: SETUP_COMMANDS[0]! },
      { label: "Set up your project", command: SETUP_COMMANDS[1]! },
      { label: "See where it stands", command: SETUP_COMMANDS[2]! },
      {
        label: "Claude Code: block edits outside the active task",
        command: "priozar check --install --agent claude",
      },
      {
        label:
          "Codex, Cursor, Gemini or Grok instead: written instructions, no blocking (use codex, cursor, gemini or grok)",
        command: "priozar check --install --agent codex",
      },
      {
        label: "Optional: give Claude Code the MCP tools as well",
        command: "claude mcp add priozar -- priozar mcp",
      },
    ],
    note: "The check reports that no work is active yet. That is expected until you start a task.",
  },
  {
    id: "no-install",
    title: "No install: add the MCP server",
    gets: "Your agent tracks plans, tasks and decisions in your project. Edits are not blocked.",
    steps: [
      {
        label: "Claude Code, from your project folder",
        command: `claude mcp add priozar -- ${LOCAL_MCP_COMMAND}`,
      },
    ],
  },
];

export const CLI_SWAP_NOTE =
  "Installed the CLI already? Use priozar mcp in place of npx -y @cojacklabs/priozar mcp.";

/** One starting point even when the client cannot run commands. */
export const KICKSTART_PROMPT = [
  "Help me connect Priozar MCP to my AI.",
  `Use ${GUIDE_URL}/agents.md and ask which app and device I use if needed.`,
  "Walk me through the simplest supported setup one step at a time.",
  "Ask before making changes, then help me verify the connection.",
  "If this app can’t connect, suggest the easiest alternative.",
].join(" ");

/** What a user adds to CLAUDE.md or AGENTS.md so the agent keeps track. */
export const TRACKING_PROMPT = [
  "## Progress tracking",
  "Track this project with Priozar.",
  "- At the start of a session, check the project status, then run `priozar upgrade` and offer the user any required actions.",
  "- Before editing files, add a task and start it.",
  "- Record each decision and why it was made.",
  "- Before finishing, run the quality gate, then finish the task.",
  "- If you stop partway, pause the task and say why.",
].join("\n");

export const HOSTED_NOTE =
  "There is also a hosted address for framework help. It cannot see your files or remember your project, so it does not track anything.";
