/**
 * Entry point bundled by scripts/build_mcp_content.mjs. It reads the CLI's own
 * sources so the public MCP content cannot drift from what the CLI does.
 */
import { mkdir, mkdtemp, readFile, rename, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { parseReleases } from "../src/changelog/releases.js";
import { collectUpgrade, type UpgradeStep } from "../src/changelog/upgrade.js";
import { commandDocs } from "../apps/core-cli/src/help/index.js";
import { createDefaultAgentRegistry } from "../src/agents/registry.js";
import { initializeProject } from "../src/commands/init.js";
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

/** The instruction files each automatic setup writes, relative to the root. */
const INSTRUCTION_FILES: Record<string, string[]> = {
  claude: ["CLAUDE.md"],
  codex: ["AGENTS.md"],
  cursor: [".cursor/rules/autoforge-context.mdc"],
  gemini: ["GEMINI.md", ".agents/rules/autoforge.md"],
  grok: ["AGENTS.md"],
};

const STATE_DIRECTORIES = [".priozar", ".autoforge"] as const;

/**
 * Runs the real adapter setup in a throwaway project and reads back what it
 * wrote, so the public text is exactly what the CLI would install.
 */
async function instructionFiles() {
  const result = [];
  for (const [agent, files] of Object.entries(INSTRUCTION_FILES)) {
    for (const stateDirectory of STATE_DIRECTORIES) {
      const root = await mkdtemp(path.join(os.tmpdir(), "priozar-mcp-gen-"));
      try {
        await mkdir(path.join(root, ".git"));
        await initializeProject({ projectRoot: root });
        if (stateDirectory !== ".priozar") {
          await rename(
            path.join(root, ".priozar"),
            path.join(root, stateDirectory),
          );
        }
        const adapter = createDefaultAgentRegistry().get(agent);
        if (!adapter) throw new Error(`Unknown agent ${agent}`);
        await adapter.setup({ projectRoot: root });
        result.push({
          agent,
          stateDirectory,
          files: await Promise.all(
            files.map(async (file) => ({
              path: file,
              content: await readFile(path.join(root, file), "utf8"),
            })),
          ),
        });
      } finally {
        await rm(root, { recursive: true, force: true });
      }
    }
  }
  return result;
}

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

/** Every release's upgrade actions, oldest first, for the get_upgrade_guide tool. */
function upgradeSteps(changelog: string): UpgradeStep[] {
  const releases = parseReleases(changelog);
  const latest = releases[0]?.version;
  if (!latest) throw new Error("CHANGELOG.md has no releases.");
  return collectUpgrade(releases, latest, "0.0.0");
}

/** One section per command, from the help registry, as command-<name>. */
function commandPages(): Section[] {
  return commandDocs()
    .filter(({ file }) => file !== "README.md")
    .map(({ file, content }) => {
      const name = file.replace(/\.md$/, "");
      return {
        id: `command-${name}`,
        title: `priozar ${name}`,
        text: content.trim(),
      };
    });
}

export async function buildContent(documents: {
  cliReference: string;
  setupGuide: string;
  changelog: string;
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
    cliReference: [...sections(documents.cliReference), ...commandPages()],
    guides: AGENT_IDS.map((agent) => ({
      agent,
      text: setupGuide(agent, documents.setupGuide),
    })),
    upgrades: upgradeSteps(documents.changelog),
    instructions: await instructionFiles(),
  };
}
