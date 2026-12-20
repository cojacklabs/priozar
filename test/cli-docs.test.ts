import { existsSync, readdirSync, readFileSync } from "node:fs";

import prettier from "prettier";
import { describe, expect, it } from "vitest";

import { commandDocs, HELP_REGISTRY } from "../apps/core-cli/src/help/index.js";

const DIRECTORY = new URL("../docs/cli/", import.meta.url);

describe("generated command docs", () => {
  it("matches the help registry, so docs/cli cannot drift from the CLI", async () => {
    for (const { file, content } of commandDocs()) {
      const committed = existsSync(new URL(file, DIRECTORY))
        ? readFileSync(new URL(file, DIRECTORY), "utf8")
        : undefined;
      const expected = await prettier.format(content, { parser: "markdown" });
      expect(committed, `${file}: run node scripts/build_cli_docs.mjs`).toBe(
        expected,
      );
    }
  });

  it("has one page per command and no extra pages", () => {
    const files = readdirSync(DIRECTORY).filter((f) => f.endsWith(".md"));
    expect(files.sort()).toEqual(
      ["README.md", ...HELP_REGISTRY.map((c) => `${c.name}.md`)].sort(),
    );
  });

  it("links every command from the index and back", () => {
    const index = readFileSync(new URL("README.md", DIRECTORY), "utf8");
    for (const command of HELP_REGISTRY) {
      expect(index).toContain(`(${command.name}.md)`);
      const page = readFileSync(
        new URL(`${command.name}.md`, DIRECTORY),
        "utf8",
      );
      expect(page).toContain("(README.md)");
    }
  });

  it("documents every switch and subcommand of every command", () => {
    for (const command of HELP_REGISTRY) {
      const page = readFileSync(
        new URL(`${command.name}.md`, DIRECTORY),
        "utf8",
      );
      for (const option of command.options ?? [])
        expect(page).toContain(`\`${option.flag}\``);
      for (const sub of command.subcommands ?? []) {
        expect(page).toContain(`## priozar ${command.name} ${sub.name}`);
        for (const option of sub.options ?? [])
          expect(page).toContain(`\`${option.flag}\``);
      }
    }
  });
});
