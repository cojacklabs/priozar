import { CLIENTS, type Client } from "../data/clients.js";
import {
  LOCAL_MCP_COMMAND,
  MCP_URL,
  SETUP_COMMANDS,
  SITE_URL,
  VERSION,
} from "../data/site.js";
import { DOCS } from "./docs.js";

const fence = (code: string, language: string) =>
  ["```" + language, code, "```"].join("\n");

export function clientMarkdown(client: Client): string {
  return [
    `# Connect ${client.name} to Priozar`,
    client.steps.map((step, index) => `${index + 1}. ${step}`).join("\n"),
    ...client.settings.map(
      (setting) =>
        `${setting.label}:\n\n${fence(setting.code, setting.language)}`,
    ),
    "## Limits",
    client.limits.map((limit) => `- ${limit}`).join("\n"),
    `From the vendor's documentation (${client.source}), read on ${client.checked}.`,
    "",
  ].join("\n\n");
}

export function connectMarkdown(): string {
  return [
    "# Connect your tool to Priozar",
    `Coding tools can run Priozar on your machine with \`${LOCAL_MCP_COMMAND}\`. Web chat uses the hosted address, ${MCP_URL}. No account is needed.`,
    CLIENTS.map(
      (client) => `- [${client.name}](${SITE_URL}/connect/${client.id}.md)`,
    ).join("\n"),
    "## What connecting does",
    "The local server runs your project: it keeps the plan and decisions in your repository and changes files only through tools your client can ask you to approve.",
    "The hosted server answers questions about the framework and validates planning files you give it. It is read-only, cannot see your files and does not remember your project.",
    "",
  ].join("\n\n");
}

export function agentsMarkdown(): string {
  return [
    "# Setting up Priozar (for AI agents)",
    "Priozar keeps a project's plan, decisions and scope in its repository.",
    "## 1. Connect the MCP server",
    "If you can run programs on the user's machine, add the local server. It includes everything below, and `project_attach` sets up memory without installing the CLI:",
    fence(LOCAL_MCP_COMMAND, "bash"),
    `Otherwise use the hosted address: ${MCP_URL} (Streamable HTTP, no authentication). Guides for each client: ${SITE_URL}/connect.md`,
    "## 2. Or set up memory with the CLI",
    "Ask the user before installing anything or changing their project. Then, at the root of the repository, run:",
    fence(SETUP_COMMANDS.join("\n"), "bash"),
    "## What to expect",
    "- The hosted server is read-only. It does not remember projects and cannot see files.",
    "- Project memory exists only after `priozar attach` has run in that repository.",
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
    "## Set up",
    [
      link("Instructions for agents", "agents.md", "start here"),
      link("Connect your tool", "connect.md", "the MCP server address"),
      ...CLIENTS.map((client) =>
        link(client.name, `connect/${client.id}.md`, "connection settings"),
      ),
    ].join("\n"),
    "## Docs",
    DOCS.map((doc) =>
      link(doc.title, `docs/${doc.slug}.md`, "from the repository"),
    ).join("\n"),
    "",
  ].join("\n\n");
}
