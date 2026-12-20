import { CLIENTS, type Client } from "../data/clients.js";
import {
  CHOICES,
  CLI_SWAP_NOTE,
  HOSTED_NOTE,
  MCP_URL,
  TRACKING_PROMPT,
  SITE_URL,
  VERSION,
} from "../data/site.js";
import { COMMAND_PAGES, DOCS } from "./docs.js";

const fence = (code: string, language: string) =>
  ["```" + language, code, "```"].join("\n");

function choicesMarkdown(): string[] {
  return [
    ...CHOICES.flatMap((choice) => [
      `## ${choice.title}`,
      choice.gets,
      ...choice.steps.map(
        (step) => `${step.label}:\n\n${fence(step.command, "bash")}`,
      ),
      ...(choice.note ? [choice.note] : []),
    ]),
    "## Then tell your agent to keep track",
    "Add this to CLAUDE.md, AGENTS.md or the tool instruction file:",
    fence(TRACKING_PROMPT, "markdown"),
  ];
}

export function clientMarkdown(client: Client): string {
  return [
    `# Connect ${client.name} to Priozar`,
    client.steps.map((step, index) => `${index + 1}. ${step}`).join("\n"),
    ...client.settings.map(
      (setting) =>
        `${setting.label}:\n\n${fence(setting.code, setting.language)}`,
    ),
    ...(client.settings.some((setting) => setting.code.includes("npx"))
      ? [CLI_SWAP_NOTE]
      : []),
    "## Limits",
    client.limits.map((limit) => `- ${limit}`).join("\n"),
    `From the vendor's documentation (${client.source}), read on ${client.checked}.`,
    "",
  ].join("\n\n");
}

export function connectMarkdown(): string {
  return [
    "# Connect your tool to Priozar",
    "Set Priozar up one of two ways, then pick your tool for its settings. No account is needed.",
    ...choicesMarkdown(),
    "## Settings for your tool",
    CLIENTS.map(
      (client) => `- [${client.name}](${SITE_URL}/connect/${client.id}.md)`,
    ).join("\n"),
    "## The hosted address",
    `${MCP_URL}: ${HOSTED_NOTE} The hosted server is read-only and does not remember your project.`,
    "",
  ].join("\n\n");
}

export function agentsMarkdown(): string {
  return [
    "# Setting up Priozar (for AI agents)",
    "Priozar keeps a project's plan, decisions and scope in its repository.",
    "Ask the user before installing anything or changing their project. Use one of the two setups below, from the root of the repository. Prefer the full setup when you can run terminal commands.",
    ...choicesMarkdown(),
    "## What to expect",
    "- With the MCP server, call project_attach first.",
    `- The hosted server (${MCP_URL}, Streamable HTTP, no authentication) is read-only. It does not remember projects and cannot see files.`,
    "- Project memory exists only after the project has been attached.",
    `- Settings for each client: ${SITE_URL}/connect.md`,
    `- Full instructions: ${SITE_URL}/docs/agent-setup.md`,
    "",
  ].join("\n\n");
}

export function llmsText(): string {
  const link = (name: string, path: string, about: string) =>
    `- [${name}](${SITE_URL}/${path}): ${about}`;
  return [
    "# Priozar",
    `> Project memory for coding agents: plan, decisions and scope kept in the repository. Version v${VERSION}.`,
    `Priozar is open source (MIT) and installs from npm as @cojacklabs/priozar. Sitemap: ${SITE_URL}/sitemap.xml`,
    "## Set up",
    [
      link("Instructions for agents", "agents.md", "start here"),
      link("Connect your tool", "connect.md", "setup choices and settings"),
      ...CLIENTS.map((client) =>
        link(client.name, `connect/${client.id}.md`, "connection settings"),
      ),
    ].join("\n"),
    "## Docs",
    DOCS.map((doc) =>
      link(doc.title, `docs/${doc.slug}.md`, "from the repository"),
    ).join("\n"),
    "## Commands",
    COMMAND_PAGES.map((doc) =>
      link(
        doc.title,
        `docs/${doc.slug}.md`,
        doc.index ? "every command, grouped" : "subcommands and switches",
      ),
    ).join("\n"),
    "## Releases",
    link("Changelog", "changelog.md", "what changed in each release"),
    link(
      "Upgrading",
      "upgrade.md",
      "what to do to bring a project up to date, release by release",
    ),
    "",
  ].join("\n\n");
}
