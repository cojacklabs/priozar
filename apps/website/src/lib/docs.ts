import agentSetup from "../../../../docs/PRIOZAR_AGENT_SETUP_GUIDE.md?raw";
import cli from "../../../../docs/PRIOZAR_CLI_REFERENCE.md?raw";
import quickstart from "../../../../docs/QUICKSTART.md?raw";
import { REPO_URL } from "../data/site.js";

const PUBLISHED = [
  {
    slug: "quickstart",
    title: "Quickstart",
    source: "docs/QUICKSTART.md",
    raw: quickstart,
  },
  {
    slug: "cli",
    title: "CLI reference",
    source: "docs/PRIOZAR_CLI_REFERENCE.md",
    raw: cli,
  },
  {
    slug: "agent-setup",
    title: "Agent setup guide",
    source: "docs/PRIOZAR_AGENT_SETUP_GUIDE.md",
    raw: agentSetup,
  },
] as const;

/**
 * Makes a doc's relative links work on the site: published docs link to their
 * pages, everything else to the file on GitHub.
 */
export function rewriteLinks(markdown: string, sourcePath: string): string {
  return markdown.replace(/\]\(([^)\s]+)\)/g, (match, target: string) => {
    if (target.startsWith("#") || /^[a-z]+:/i.test(target)) return match;
    const url = new URL(target, `file:///${sourcePath}`);
    const path = url.pathname.slice(1);
    const page = PUBLISHED.find((doc) => doc.source === path);
    return page
      ? `](/docs/${page.slug}${url.hash})`
      : `](${REPO_URL}/blob/main/${path}${url.hash})`;
  });
}

export const DOCS = PUBLISHED.map(({ raw, ...doc }) => ({
  ...doc,
  markdown: rewriteLinks(raw, doc.source),
}));
