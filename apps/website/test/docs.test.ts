import { describe, expect, it } from "vitest";
import {
  DOCS,
  guidePath,
  rewriteLinks,
  renderMarkdown,
} from "../src/lib/docs.js";
import { REPO_URL } from "../src/data/site.js";
import { page } from "./dist.js";

const rewrite = (markdown: string) =>
  rewriteLinks(markdown, "docs/QUICKSTART.md");

describe("docs", () => {
  it("points links between published docs at their pages", () => {
    expect(rewrite("[a](PRIOZAR_CLI_REFERENCE.md#x)")).toBe("[a](/docs#x)");
  });

  it("points other repository links at GitHub", () => {
    expect(rewrite("[a](./CROSS_AGENT_HANDOFFS.md)")).toBe(
      `[a](${REPO_URL}/blob/main/docs/CROSS_AGENT_HANDOFFS.md)`,
    );
    expect(rewrite("[a](../README.md)")).toBe(
      `[a](${REPO_URL}/blob/main/README.md)`,
    );
  });

  it("leaves anchors and web addresses alone", () => {
    const markdown = "[a](#top) [b](https://x.dev)";
    expect(rewrite(markdown)).toBe(markdown);
  });

  it("renders each doc under its own heading", () => {
    expect(DOCS.map((doc) => doc.slug)).toEqual([
      "quickstart",
      "cli",
      "agent-setup",
    ]);
    for (const doc of DOCS) {
      const headings = page(guidePath(doc.slug)).querySelectorAll("h1");
      expect(headings).toHaveLength(1);
      expect(headings[0]!.text).toBe(/^# (.+)$/m.exec(doc.markdown)![1]);
    }
  });
});

describe("renderMarkdown", () => {
  it("gives headings the ids that doc links point at", async () => {
    const html = await renderMarkdown(
      "## Local MCP Server\n\n## `priozar done`\n\n## Local MCP Server",
    );
    expect(html).toContain('<h2 id="local-mcp-server">');
    expect(html).toContain('<h2 id="priozar-done">');
    expect(html).toContain('<h2 id="local-mcp-server-1">');
  });
});
