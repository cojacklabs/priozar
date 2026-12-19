import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { parseReleases } from "../src/changelog/releases.js";
import {
  collectUpgrade,
  formatUpgrade,
  upgradeActions,
} from "../src/changelog/upgrade.js";
import { runUpgradeCommand } from "../src/commands/changelog.js";
import { EXIT_CODE } from "../src/core/errors.js";

const changelog = readFileSync(
  new URL("../CHANGELOG.md", import.meta.url),
  "utf8",
);
const releases = parseReleases(changelog);

const SAMPLE = `# Changelog

## [0.2.0] - 2026-02-01

### Upgrade

- **Recommended:** Run the doctor.
- **Required:** Move the folder.

## [0.1.0] - 2026-01-01

### Added

- Something.

### Upgrade

- Do a thing with no level.
- **None:** Nothing.
`;

describe("upgrade actions", () => {
  const sample = parseReleases(SAMPLE);

  it("reads the level of each action and lists required ones first", () => {
    expect(upgradeActions(sample[0]!)).toEqual([
      { level: "required", text: "Move the folder." },
      { level: "recommended", text: "Run the doctor." },
    ]);
  });

  it("treats an action without a level as recommended", () => {
    expect(upgradeActions(sample[1]!)).toEqual([
      { level: "recommended", text: "Do a thing with no level." },
      { level: "none", text: "Nothing." },
    ]);
  });

  it("returns the releases after a version, oldest first, up to the installed one", () => {
    expect(
      collectUpgrade(sample, "0.2.0", "0.1.0").map((step) => step.version),
    ).toEqual(["0.2.0"]);
    expect(
      collectUpgrade(sample, "0.2.0", "0.0.0").map((step) => step.version),
    ).toEqual(["0.1.0", "0.2.0"]);
  });

  it("returns only the installed release when no version is given", () => {
    expect(collectUpgrade(sample, "0.1.0").map((step) => step.version)).toEqual(
      ["0.1.0"],
    );
  });

  it("does not include releases newer than the installed one", () => {
    expect(collectUpgrade(sample, "0.1.0", "0.0.0")).toHaveLength(1);
  });

  it("says that the command only lists required actions", () => {
    const text = formatUpgrade(
      collectUpgrade(sample, "0.2.0", "0.0.0"),
      "0.2.0",
      "0.0.0",
    );
    expect(text).toContain("REQUIRED: Move the folder.");
    expect(text).toContain("1 required action(s). Ask the user");
  });
});

describe("the Priozar changelog", () => {
  it("has an Upgrade block with a level on every action, for every release since 0.2.0", () => {
    const since = releases.filter((release) => {
      const [major, minor] = release.version.split(".").map(Number);
      return major! > 0 || minor! >= 2;
    });
    expect(since.length).toBeGreaterThanOrEqual(5);
    for (const release of since) {
      const section = release.sections.find((s) => s.title === "Upgrade");
      expect(section, `${release.version} has an Upgrade block`).toBeDefined();
      expect(section!.items.length).toBeGreaterThan(0);
      for (const item of section!.items) {
        expect(item, release.version).toMatch(
          /^\*\*(Required|Recommended|None):\*\* \S/,
        );
      }
    }
  });
});

describe("priozar upgrade", () => {
  async function run(args: string[]) {
    const out: string[] = [];
    const err: string[] = [];
    const code = await runUpgradeCommand({
      args,
      installedVersion: releases[0]!.version,
      output: {
        stdout: (line: string) => out.push(line),
        stderr: (line: string) => err.push(line),
      },
    });
    return { code, out: out.join("\n"), err: err.join("\n") };
  }

  it("shows the installed release", async () => {
    const result = await run([]);
    expect(result.code).toBe(EXIT_CODE.success);
    expect(result.out).toContain(`Upgrade notes for ${releases[0]!.version}`);
  });

  it("lists every release after --from, oldest first", async () => {
    const result = await run(["--from", "0.2.0"]);
    expect(result.out).toContain("Upgrade from 0.2.0");
    expect(result.out.indexOf("0.3.0 (")).toBeLessThan(
      result.out.indexOf("0.3.1 ("),
    );
    expect(result.out).not.toContain("\n0.2.0 (");
  });

  it("prints JSON", async () => {
    const result = await run(["--from", "v0.3.0", "--json"]);
    const parsed = JSON.parse(result.out) as {
      from: string;
      steps: { version: string }[];
    };
    expect(parsed.from).toBe("0.3.0");
    expect(parsed.steps[0]?.version).toBe("0.3.1");
  });

  it("refuses a bad version or an unknown flag", async () => {
    expect((await run(["--from", "soon"])).code).toBe(EXIT_CODE.usage);
    expect((await run(["--from"])).code).toBe(EXIT_CODE.usage);
    expect((await run(["--now"])).code).toBe(EXIT_CODE.usage);
  });
});
