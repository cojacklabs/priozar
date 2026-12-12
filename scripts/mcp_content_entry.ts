/**
 * Entry point bundled by scripts/build_mcp_content.mjs. It reads the CLI's own
 * sources so the public MCP content cannot drift from what the CLI does.
 */
import { createDefaultAgentRegistry } from "../src/agents/registry.js";
import { createInitialDoctrineRegistry } from "../src/doctrine/builtins.js";
import {
  inputSchemaJson,
  listInputSchemas,
} from "../src/input-schemas/catalog.js";

export const AGENT_IDS = [
  "claude",
  "codex",
  "cursor",
  "gemini",
  "grok",
  "generic",
] as const;

export interface Section {
  id: string;
  title: string;
  text: string;
}

function slug(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Splits a Markdown document on its second-level headings. */
export function sections(markdown: string): Section[] {
  const result: Section[] = [];
  let current: { title: string; lines: string[] } | null = null;
  let fenced = false;
  for (const line of markdown.split("\n")) {
    if (line.startsWith("```")) fenced = !fenced;
    if (!fenced && line.startsWith("## ")) {
      if (current) result.push(finish(current));
      current = { title: line.slice(3).trim(), lines: [line] };
    } else {
      current?.lines.push(line);
    }
  }
  if (current) result.push(finish(current));
  return result;
}

function finish(section: { title: string; lines: string[] }): Section {
  return {
    id: slug(section.title),
    title: section.title,
    text: section.lines.join("\n").trim(),
  };
}

function setupGuide(agentId: string, setupGuideDocument: string): string {
  const adapter = createDefaultAgentRegistry().get(agentId);
  if (!adapter) throw new Error(`Unknown agent ${agentId}`);
  const { enforcement, setup } = adapter.capabilities;
  const automatic = setup === "automatic";
  const steps = [
    "npm install -g @cojacklabs/priozar",
    'priozar attach "$PWD"',
    automatic
      ? `priozar check --install --agent ${agentId}`
      : "priozar contract generate generic",
    "priozar doctor",
    "priozar recap",
  ];
  return [
    `# Priozar setup for ${agentId}`,
    "",
    `Guardrail enforcement for this agent: ${enforcement}.`,
    "",
    "Run from the root of your Git repository:",
    "",
    "```bash",
    ...steps,
    "```",
    "",
    setupGuideDocument.trim(),
  ].join("\n");
}

export function buildContent(documents: {
  cliReference: string;
  setupGuide: string;
}) {
  const registry = createInitialDoctrineRegistry("2026-01-01T00:00:00.000Z");
  return {
    doctrines: registry.doctrines.map((doctrine) => ({
      name: doctrine.name,
      title: doctrine.title,
      summary: doctrine.summary,
      content: doctrine.content,
    })),
    schemas: listInputSchemas().map((id) => ({
      id,
      schema: inputSchemaJson(id),
    })),
    cliReference: sections(documents.cliReference),
    guides: AGENT_IDS.map((agent) => ({
      agent,
      text: setupGuide(agent, documents.setupGuide),
    })),
  };
}
