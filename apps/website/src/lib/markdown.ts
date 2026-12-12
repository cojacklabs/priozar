import { CLIENTS, type Client } from "../data/clients.js";
import { MCP_URL, SETUP_COMMANDS, SITE_URL, VERSION } from "../data/site.js";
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
    `Every client uses one address: ${MCP_URL}. No account is needed.`,
    CLIENTS.map(
      (client) => `- [${client.name}](${SITE_URL}/connect/${client.id}.md)`,
    ).join("\n"),
    "## What connecting does",
    "The server answers questions about the framework and validates planning files you give it. It is read-only, it cannot see your files and it does not remember your project. Project memory is created on your machine by `priozar attach`.",
    "",
  ].join("\n\n");
}

export function agentsMarkdown(): string {
  return [
    "# Setting up Priozar (for AI agents)",
    "Priozar keeps a project's plan, decisions and scope in its repository.",
    "## 1. Connect the MCP server",
    `Address: ${MCP_URL} (Streamable HTTP, no authentication). Guides for each client: ${SITE_URL}/connect.md`,
    "## 2. Set up memory in the project",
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
