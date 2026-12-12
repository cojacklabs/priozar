import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

// The website publishes these files, and a docs-only change does not rebuild
// it in CI, so their links are checked here.
const published = [
  "docs/QUICKSTART.md",
  "docs/PRIOZAR_CLI_REFERENCE.md",
  "docs/PRIOZAR_AGENT_SETUP_GUIDE.md",
];
const root = path.resolve(import.meta.dirname, "..");

describe("docs published on priozar.sh", () => {
  it.each(published)("%s has no broken relative links", (source) => {
    const markdown = readFileSync(path.join(root, source), "utf8");
    const broken = [...markdown.matchAll(/\]\(([^)\s]+)\)/g)]
      .map((match) => match[1]!.split("#")[0]!)
      .filter((target) => target !== "" && !/^[a-z]+:/i.test(target))
      .filter(
        (target) =>
          !existsSync(path.resolve(root, path.dirname(source), target)),
      );
    expect(broken).toEqual([]);
  });
});
