import { describe, expect, it } from "vitest";
import { ALL_DOCS, COMMAND_PAGES, DOCS } from "../src/lib/docs.js";
import { publicPaths } from "../src/lib/seo.js";
import { file, page } from "./dist.js";

describe("command pages", () => {
  it("publishes one page per command and an index", () => {
    expect(COMMAND_PAGES[0]?.slug).toBe("cli/commands");
    const names = COMMAND_PAGES.slice(1).map((doc) => doc.slug);
    expect(names).toContain("cli/status");
    expect(names).toContain("cli/strategy");
    expect(new Set(names).size).toBe(names.length);
    expect(ALL_DOCS).toHaveLength(DOCS.length + COMMAND_PAGES.length);
  });

  it("renders each page under one heading, with a Markdown twin", () => {
    for (const doc of COMMAND_PAGES) {
      expect(page(`/docs/${doc.slug}`).querySelectorAll("h1")).toHaveLength(1);
      expect(file(`docs/${doc.slug}.md`)).toBe(doc.markdown);
    }
  });

  it("links the commands to each other without leaving the site", () => {
    const index = COMMAND_PAGES[0]!.markdown;
    expect(index).toContain("(/docs/cli/status)");
    expect(index).not.toContain(".md)");
    const status = COMMAND_PAGES.find((doc) => doc.slug === "cli/status")!;
    expect(status.markdown).toContain("(/docs/cli/commands)");
  });

  it("is in the sitemap and in llms.txt", () => {
    expect(publicPaths()).toContain("/docs/cli/strategy");
    expect(file("llms.txt")).toContain("docs/cli/strategy.md");
  });

  it("is linked from the CLI reference", () => {
    const reference = DOCS.find((doc) => doc.slug === "cli")!;
    expect(reference.markdown).toContain("(/docs/cli/commands)");
  });
});
