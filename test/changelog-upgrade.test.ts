import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { readFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { parseReleases } from "../src/changelog/releases.js";
import {
  collectUpgrade,
  formatUpgrade,
  upgradeActions,
} from "../src/changelog/upgrade.js";
import { runUpgradeCommand } from "../src/commands/changelog.js";
import {
  readUpgradeRecord,
  upgradeRecordPath,
  writeUpgradeRecord,
} from "../src/changelog/upgrade-record.js";
import { runDoctor } from "../src/commands/doctor.js";
import { initializeProject, runInitCommand } from "../src/commands/init.js";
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
      startDirectory: os.tmpdir(),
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

const projects: string[] = [];
afterEach(async () => {
  await Promise.all(
    projects.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

async function project(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "priozar-upgrade-"));
  projects.push(root);
  await mkdir(path.join(root, ".git"));
  await initializeProject({ projectRoot: root });
  return root;
}

async function runIn(root: string, args: string[], installed: string) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runUpgradeCommand({
    args,
    installedVersion: installed,
    startDirectory: root,
    output: {
      stdout: (line: string) => out.push(line),
      stderr: (line: string) => err.push(line),
    },
  });
  return { code, out: out.join("\n"), err: err.join("\n") };
}

describe("upgrade tracking", () => {
  it("writes and reads the reviewed version in a file of its own", async () => {
    const root = await project();
    expect(await readUpgradeRecord(root)).toBeUndefined();
    await writeUpgradeRecord(root, "0.3.3");
    expect((await readUpgradeRecord(root))?.reviewedVersion).toBe("0.3.3");
    expect(upgradeRecordPath(root)).toBe(
      path.join(root, ".priozar", "upgrade.json"),
    );
  });

  it("ignores a damaged record", async () => {
    const root = await project();
    await writeFile(upgradeRecordPath(root), "{not json");
    expect(await readUpgradeRecord(root)).toBeUndefined();
  });

  it("lists the releases since the recorded version", async () => {
    const root = await project();
    await writeUpgradeRecord(root, "0.3.0");
    const result = await runIn(root, [], "0.3.2");
    expect(result.out).toContain("Upgrade from 0.3.0 to 0.3.2");
    expect(result.out).toContain("0.3.1 (");
    expect(result.out).not.toContain("\n0.3.0 (");
    expect(result.out).toContain("last reviewed 0.3.0");
    expect(result.out).toContain("priozar upgrade --acknowledge");
  });

  it("says a project is up to date once it has reviewed the installed version", async () => {
    const root = await project();
    await writeUpgradeRecord(root, "0.3.2");
    const result = await runIn(root, [], "0.3.2");
    expect(result.out).toContain("up to date");
  });

  it("falls back to the installed release and asks for a record when none exists", async () => {
    const root = await project();
    const result = await runIn(root, [], "0.3.2");
    expect(result.out).toContain("Upgrade notes for 0.3.2");
    expect(result.out).toContain("has not recorded a reviewed version");
  });

  it("lets --from override the record", async () => {
    const root = await project();
    await writeUpgradeRecord(root, "0.3.1");
    const result = await runIn(root, ["--from", "0.2.0"], "0.3.2");
    expect(result.out).toContain("Upgrade from 0.2.0");
  });

  it("--acknowledge records the installed version and is the only write", async () => {
    const root = await project();
    const result = await runIn(root, ["--acknowledge"], "0.3.2");
    expect(result.code).toBe(EXIT_CODE.success);
    expect((await readUpgradeRecord(root))?.reviewedVersion).toBe("0.3.2");
    await runIn(root, [], "0.3.2");
    await runIn(root, ["--json"], "0.3.2");
    expect((await readUpgradeRecord(root))?.reviewedVersion).toBe("0.3.2");
  });

  it("--acknowledge refuses outside a project and with other flags", async () => {
    const empty = await mkdtemp(path.join(os.tmpdir(), "priozar-empty-"));
    projects.push(empty);
    expect((await runIn(empty, ["--acknowledge"], "0.3.2")).code).toBe(
      EXIT_CODE.invalidState,
    );
    const root = await project();
    expect((await runIn(root, ["--acknowledge", "--json"], "0.3.2")).code).toBe(
      EXIT_CODE.usage,
    );
    expect(
      (await runIn(root, ["--acknowledge", "--from", "0.2.0"], "0.3.2")).code,
    ).toBe(EXIT_CODE.usage);
  });

  it("puts the reviewed version in the JSON", async () => {
    const root = await project();
    await writeUpgradeRecord(root, "0.3.0");
    const parsed = JSON.parse((await runIn(root, ["--json"], "0.3.2")).out);
    expect(parsed.recorded).toBe("0.3.0");
    expect(parsed.from).toBe("0.3.0");
  });

  it("init records the installed version", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "priozar-init-"));
    projects.push(root);
    await mkdir(path.join(root, ".git"));
    await runInitCommand({
      args: [],
      startDirectory: root,
      installedVersion: "0.3.4",
      output: { stdout: () => undefined, stderr: () => undefined },
    });
    expect((await readUpgradeRecord(root))?.reviewedVersion).toBe("0.3.4");
  });

  it("doctor warns when required actions were added since the recorded version", async () => {
    const root = await project();
    await writeUpgradeRecord(root, "0.3.0");
    const report = await runDoctor({
      startDirectory: root,
      installedVersion: "0.3.2",
    });
    const check = report.checks.find((item) => item.id === "upgrade-review");
    expect(check?.status).toBe("warning");
    expect(check?.message).toContain("priozar upgrade");
    expect(report.healthy).toBe(true);
  });

  it("doctor says nothing for a project with no record or one that is current", async () => {
    const root = await project();
    const none = await runDoctor({
      startDirectory: root,
      installedVersion: "0.3.2",
    });
    expect(none.checks.some((item) => item.id === "upgrade-review")).toBe(
      false,
    );
    await writeUpgradeRecord(root, "0.3.2");
    const current = await runDoctor({
      startDirectory: root,
      installedVersion: "0.3.2",
    });
    expect(current.checks.some((item) => item.id === "upgrade-review")).toBe(
      false,
    );
  });
});
