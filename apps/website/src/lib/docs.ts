import { marked, Renderer } from "marked";
import agentSetup from "../../../../docs/PRIOZAR_AGENT_SETUP_GUIDE.md?raw";
import cli from "../../../../docs/PRIOZAR_CLI_REFERENCE.md?raw";
import quickstart from "../../../../docs/QUICKSTART.md?raw";
import { REPO_URL } from "../data/site.js";

const PUBLISHED = [
  {
    slug: "quickstart",
    description:
      "Install Priozar or add its MCP server, set up a project and finish a first validated, resumable work item.",
    title: "Quickstart",
    source: "docs/QUICKSTART.md",
    raw: quickstart,
  },
  {
    slug: "cli",
    description:
      "Every Priozar command, with its options and examples, for planning, tasks, decisions and checks.",
    title: "CLI reference",
    source: "docs/PRIOZAR_CLI_REFERENCE.md",
    raw: cli,
  },
  {
    slug: "agent-setup",
    description:
      "The procedure a coding agent follows to join a project, resume after a handoff and continue after Priozar updates.",
    title: "Agent setup guide",
    source: "docs/PRIOZAR_AGENT_SETUP_GUIDE.md",
    raw: agentSetup,
  },
] as const;

/**
 * Makes a doc's relative links work on the site: published docs link to their
 * pages, everything else to the file on GitHub.
 */
const COMMAND_FILES = import.meta.glob("../../../../docs/cli/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

/** One page per command, generated into docs/cli from the CLI help registry. */
export const CLI_PAGES = Object.entries(COMMAND_FILES)
  .map(([path, raw]) => {
    const file = path.split("/").pop() as string;
    const name = file.replace(/\.md$/, "");
    const index = name === "README";
    const source = `docs/cli/${file}`;
    const summary = raw.split("\n").find((line, i) => i > 1 && line.trim());
    return {
      slug: index ? "cli/commands" : `cli/${name}`,
      title: index ? "CLI commands" : `priozar ${name}`,
      description: index
        ? "Every Priozar command, grouped, with a page for each subcommand and switch."
        : `${summary ?? name}. Subcommands, switches and examples.`,
      source,
      index,
      raw,
    };
  })
  .sort(
    (a, b) => Number(b.index) - Number(a.index) || a.slug.localeCompare(b.slug),
  );

export function guidePath(slug: string): string {
  if (slug === "quickstart") return "/setup";
  if (slug === "agent-setup") return "/setup/agent-setup";
  if (slug === "cli") return "/docs";
  return `/docs/${slug}`;
}

export function rewriteLinks(markdown: string, sourcePath: string): string {
  return markdown.replace(/\]\(([^)\s]+)\)/g, (match, target: string) => {
    if (target.startsWith("#") || /^[a-z]+:/i.test(target)) return match;
    const url = new URL(target, `file:///${sourcePath}`);
    const path = url.pathname.slice(1);
    const page = [...PUBLISHED, ...CLI_PAGES].find(
      (doc) => doc.source === path,
    );
    return page
      ? `](${guidePath(page.slug)}${url.hash})`
      : `](${REPO_URL}/blob/main/${path}${url.hash})`;
  });
}

/** Markdown to HTML, with GitHub-style heading ids so `#section` links work. */
export async function renderMarkdown(markdown: string): Promise<string> {
  const seen = new Map<string, number>();
  const renderer = new Renderer();
  renderer.heading = function ({ tokens, depth }) {
    const html = this.parser.parseInline(tokens);
    const slug = html
      .replace(/<[^>]*>|&#?\w+;/g, "")
      .toLowerCase()
      .replace(/[^\p{L}\p{N} _-]/gu, "")
      .replace(/ /g, "-");
    const count = seen.get(slug) ?? 0;
    seen.set(slug, count + 1);
    const id = count ? `${slug}-${count}` : slug;
    return `<h${depth} id="${id}">${html}</h${depth}>\n`;
  };
  return marked.parse(markdown, { renderer });
}

export const DOCS = PUBLISHED.map(({ raw, ...doc }) => ({
  ...doc,
  markdown: rewriteLinks(raw, doc.source),
}));

export const COMMAND_PAGES = CLI_PAGES.map(({ raw, ...doc }) => ({
  ...doc,
  markdown: rewriteLinks(raw, doc.source),
}));

/** Every page under /docs, for routes and the sitemap. */
export const ALL_DOCS = [...DOCS, ...COMMAND_PAGES];
