import { describe, expect, it } from "vitest";
import {
  findDisclosures,
  trackedFiles,
  workspaceNames,
} from "../scripts/check_disclosure.mjs";

// Forbidden strings are assembled so this file does not trip the check itself.
const names = new Set(["@cojacklabs/priozar-protocol"]);
const scope = "@cojacklabs/";
const host = "github.com/" + "cojacklabs/";
const check = (path: string, content = "") =>
  findDisclosures([{ path, content }], names);

describe("public disclosure check", () => {
  it("rejects a synthetic private document", () => {
    expect(
      check("docs/notes.md", "Never publish " + "this file in MIT."),
    ).toEqual(["docs/notes.md: confidentiality marker"]);
    expect(
      check("docs/notes.md", `See https://${host}example-private`),
    ).toEqual(["docs/notes.md: link to a repository that is not public"]);
  });

  it("rejects a tracked internal handoff and internal state", () => {
    for (const path of [
      "planning/PRIOZAR_V9_IMPLEMENTATION_HANDOFF.md",
      "docs/PRIOZAR_V9_IMPLEMENTATION_HANDOFF.md",
      "docs/planning/roadmap.md",
      "dev/pilot/notes.md",
      ".priozar/state/work.json",
      ".env",
      "apps/service/.env.production",
    ])
      expect(check(path), path).not.toEqual([]);
  });

  it("rejects private imports and dependencies", () => {
    for (const line of [
      `import { x } from "${scope}example-private";`,
      `export * from "${scope}example-private/db";`,
      `await import("${scope}example-private");`,
      `require("${scope}example-private");`,
      `import y from "${"../".repeat(3)}example-private/index.js";`,
    ])
      expect(check("src/a.ts", line), line).toHaveLength(1);
    for (const dependencies of [
      { [`${scope}example-private`]: "^1.0.0" },
      { other: "file:../../../example-private" },
      { other: "git+ssh://example.invalid/private.git" },
    ])
      expect(
        check("packages/sdk/package.json", JSON.stringify({ dependencies })),
      ).not.toEqual([]);
  });

  it("accepts public fixtures and approved guides", () => {
    expect(
      findDisclosures(
        [
          {
            path: "docs/QUICKSTART.md",
            content: `Clone https://${host}priozar.git and read .env.example.`,
          },
          { path: ".env.example", content: "PORT=3000" },
          {
            path: "packages/sdk/src/index.ts",
            content: `import "${scope}priozar-protocol";\nimport "../test/a.js";`,
          },
          {
            path: "test/fixtures/handoffs/claude-to-codex.json",
            content: "{}",
          },
        ],
        names,
      ),
    ).toEqual([]);
  });

  it("passes on the files this repository tracks", () => {
    const files = trackedFiles();
    expect(findDisclosures(files, workspaceNames(files))).toEqual([]);
  });
});
