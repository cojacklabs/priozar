import { readFileSync } from "node:fs";

import { z } from "zod";

import {
  defineTool,
  type ResourceDefinition,
  type ToolDefinition,
} from "./tools.js";

const bundleSchema = z.object({
  hash: z.string(),
  doctrines: z.array(
    z.object({
      name: z.string(),
      title: z.string(),
      summary: z.string(),
      content: z.string(),
    }),
  ),
  schemas: z.array(
    z.object({ id: z.string(), schema: z.record(z.string(), z.unknown()) }),
  ),
  cliReference: z.array(
    z.object({ id: z.string(), title: z.string(), text: z.string() }),
  ),
  guides: z.array(z.object({ agent: z.string(), text: z.string() })),
  upgrades: z.array(
    z.object({
      version: z.string(),
      date: z.string().nullable(),
      actions: z.array(
        z.object({
          level: z.enum(["required", "recommended", "none"]),
          text: z.string(),
        }),
      ),
    }),
  ),
  instructions: z.array(
    z.object({
      agent: z.string(),
      stateDirectory: z.literal(".priozar"),
      files: z.array(z.object({ path: z.string(), content: z.string() })),
    }),
  ),
});

export type ContentBundle = z.infer<typeof bundleSchema>;

const MAX_RESULTS = 10;
const EXCERPT_LENGTH = 300;

/**
 * Reads the generated bundle shipped with the package. It is produced by
 * scripts/build_mcp_content.mjs; do not edit it by hand.
 */
export function loadContentBundle(): ContentBundle {
  const location = new URL("../content/bundle.json", import.meta.url);
  return bundleSchema.parse(JSON.parse(readFileSync(location, "utf8")));
}

// The same order as src/changelog/releases.ts, which this package cannot import.
export function compareVersions(left: string, right: string): number {
  const [leftCore = "", leftPre] = left.split("-");
  const [rightCore = "", rightPre] = right.split("-");
  const a = leftCore.split(".").map(Number);
  const b = rightCore.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference;
  }
  if (leftPre === rightPre) return 0;
  if (leftPre === undefined) return 1;
  if (rightPre === undefined) return -1;
  const [leftStage = "", leftNumber] = leftPre.split(".");
  const [rightStage = "", rightNumber] = rightPre.split(".");
  if (leftStage !== rightStage) return leftStage < rightStage ? -1 : 1;
  return Number(leftNumber) - Number(rightNumber);
}

export function names(values: string[]): [string, ...string[]] {
  const [first, ...rest] = values;
  if (first === undefined) throw new Error("The content bundle is incomplete.");
  return [first, ...rest];
}

function find<T>(items: T[], matches: (item: T) => boolean): T {
  const item = items.find(matches);
  if (!item) throw new Error("Not found in the content bundle.");
  return item;
}

interface Searchable {
  source: string;
  title: string;
  text: string;
}

function searchable(bundle: ContentBundle): Searchable[] {
  return [
    ...bundle.doctrines.map((doctrine) => ({
      source: `get_doctrine name=${doctrine.name}`,
      title: doctrine.title,
      text: doctrine.content,
    })),
    ...bundle.cliReference.map((section) => ({
      source: `get_cli_reference section=${section.id}`,
      title: section.title,
      text: section.text,
    })),
    // Every guide ends with the same setup document, so one is enough.
    ...bundle.guides.slice(0, 1).map((guide) => ({
      source: `get_setup_guide agent=${guide.agent}`,
      title: "Agent setup guide",
      text: guide.text,
    })),
  ];
}

/** Plain term-count ranking over a small fixed corpus; no index to maintain. */
function search(corpus: Searchable[], query: string): string {
  const terms = [...new Set(query.toLowerCase().match(/[a-z0-9-]{2,}/g) ?? [])];
  const ranked = corpus
    .map((entry) => {
      const haystack = `${entry.title}\n${entry.text}`.toLowerCase();
      const positions = terms.map((term) => haystack.indexOf(term));
      const score = terms.reduce(
        (total, term) => total + haystack.split(term).length - 1,
        0,
      );
      const matched = positions.filter((position) => position >= 0);
      return {
        entry,
        score,
        matched: matched.length,
        at: Math.min(...matched),
      };
    })
    .filter((result) => result.score > 0)
    .sort((a, b) => b.matched - a.matched || b.score - a.score)
    .slice(0, MAX_RESULTS)
    .map(({ entry, at }) => {
      const start = Math.max(0, at - entry.title.length - EXCERPT_LENGTH / 3);
      return {
        source: entry.source,
        title: entry.title,
        excerpt: entry.text.slice(start, start + EXCERPT_LENGTH),
      };
    });
  return JSON.stringify({ results: ranked }, null, 2);
}

export function createContentTools(bundle: ContentBundle): ToolDefinition[] {
  const corpus = searchable(bundle);
  const doctrineNames = names(bundle.doctrines.map((item) => item.name));
  const schemaIds = names(bundle.schemas.map((item) => item.id));
  const sectionIds = names(bundle.cliReference.map((item) => item.id));
  const agentIds = names(bundle.guides.map((item) => item.agent));
  return [
    defineTool({
      name: "list_doctrines",
      title: "List doctrines",
      description:
        "List Priozar's built-in behavior doctrines with a one-line summary each.",
      inputShape: {},
      run: () =>
        JSON.stringify(
          bundle.doctrines.map(({ name, summary }) => ({ name, summary })),
          null,
          2,
        ),
    }),
    defineTool({
      name: "get_doctrine",
      title: "Get a doctrine",
      description: "Return the full text of one built-in doctrine.",
      inputShape: { name: z.enum(doctrineNames) },
      run: (input) =>
        find(bundle.doctrines, (item) => item.name === input.name).content,
    }),
    defineTool({
      name: "list_schemas",
      title: "List input schemas",
      description:
        "List the ids of the JSON Schemas for Priozar command inputs.",
      inputShape: {},
      run: () => JSON.stringify(schemaIds),
    }),
    defineTool({
      name: "get_schema",
      title: "Get an input schema",
      description: "Return one Priozar input JSON Schema.",
      inputShape: { id: z.enum(schemaIds) },
      run: (input) =>
        JSON.stringify(
          find(bundle.schemas, (item) => item.id === input.id).schema,
          null,
          2,
        ),
    }),
    defineTool({
      name: "get_cli_reference",
      title: "Get the CLI reference",
      description:
        "Return the Priozar command reference, or one section of it. Sections named command-<name> (for example command-strategy) document one command with every subcommand and switch. Without a section, returns the list of sections.",
      inputShape: { section: z.enum(sectionIds).optional() },
      run: (input) =>
        input.section === undefined
          ? JSON.stringify(
              bundle.cliReference.map(({ id, title }) => ({ id, title })),
              null,
              2,
            )
          : find(bundle.cliReference, (item) => item.id === input.section).text,
    }),
    defineTool({
      name: "get_setup_guide",
      title: "Get an agent setup guide",
      description:
        "Return the steps to set up Priozar in a repository for one coding agent.",
      inputShape: { agent: z.enum(agentIds) },
      run: (input) =>
        find(bundle.guides, (item) => item.agent === input.agent).text,
    }),
    defineTool({
      name: "get_upgrade_guide",
      title: "Get the upgrade guide",
      description:
        "Return what to do to move a project to the latest Priozar, release by release after the version it was last on. Each action is required, recommended or none. Required actions change the project, so ask the user before running them.",
      inputShape: {
        from: z
          .string()
          .regex(/^v?\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/)
          .optional(),
      },
      run(input) {
        const from =
          input.from === undefined
            ? undefined
            : String(input.from).replace(/^v/, "");
        const latest = bundle.upgrades.at(-1)?.version ?? null;
        const steps = bundle.upgrades.filter((step) =>
          from === undefined
            ? step.version === latest
            : compareVersions(step.version, from) > 0,
        );
        return JSON.stringify(
          { from: from ?? null, to: latest, steps },
          null,
          2,
        );
      },
    }),
    defineTool({
      name: "search_docs",
      title: "Search Priozar documentation",
      description:
        "Search the doctrines, CLI reference and setup guide. Returns up to ten excerpts and the tool call that reads each in full.",
      inputShape: { query: z.string().min(2).max(200) },
      run: (input) => search(corpus, String(input.query)),
    }),
  ];
}

export function createContentResources(
  bundle: ContentBundle,
): ResourceDefinition[] {
  return [
    ...bundle.doctrines.map((doctrine) => ({
      name: `doctrine-${doctrine.name}`,
      uri: `priozar://doctrines/${doctrine.name}`,
      title: doctrine.title,
      mimeType: "text/markdown" as const,
      text: doctrine.content,
    })),
    ...bundle.schemas.map((item) => ({
      name: `schema-${item.id}`,
      uri: `priozar://schemas/${item.id}`,
      title: `Input schema ${item.id}`,
      mimeType: "application/schema+json" as const,
      text: JSON.stringify(item.schema, null, 2),
    })),
    ...bundle.guides.map((guide) => ({
      name: `guide-${guide.agent}`,
      uri: `priozar://guides/${guide.agent}`,
      title: `Setup guide for ${guide.agent}`,
      mimeType: "text/markdown" as const,
      text: guide.text,
    })),
  ];
}
