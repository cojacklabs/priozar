import { describe, expect, it, vi } from "vitest";

import { runChangelogCommand } from "../src/commands/changelog.js";
import { EXIT_CODE } from "../src/core/errors.js";
import {
  compareVersions,
  formatRelease,
  parseReleases,
} from "../src/changelog/releases.js";

const SAMPLE = `# Changelog

## [Unreleased]

## [0.2.0] - 2026-12-15

A profile of standards.

### Added

- A user profile that projects adopt, with
  exceptions that need approval.
- \`priozar audit\`.

### Fixed

- A branch rule counts only \`origin\` branches.

## [0.1.0] - 2026-12-12

The first release.

## [0.25.3] - 2026-08-30

An older series with higher numbers.

### Fixed

- Something old.
`;

function capture() {
  return { stdout: vi.fn(), stderr: vi.fn() };
}

describe("parseReleases", () => {
  it("lists Priozar releases newest first and leaves out Unreleased", () => {
    expect(parseReleases(SAMPLE).map((release) => release.version)).toEqual([
      "0.2.0",
      "0.1.0",
    ]);
  });

  it("stops where the version numbers start higher again", () => {
    expect(
      parseReleases(SAMPLE).some((release) => release.version === "0.25.3"),
    ).toBe(false);
  });

  it("reads the summary, sections and wrapped bullets", () => {
    const [release] = parseReleases(SAMPLE);
    expect(release).toMatchObject({
      version: "0.2.0",
      date: "2026-12-15",
      summary: "A profile of standards.",
    });
    expect(release?.sections).toEqual([
      {
        title: "Added",
        items: [
          "A user profile that projects adopt, with exceptions that need approval.",
          "`priozar audit`.",
        ],
      },
      {
        title: "Fixed",
        items: ["A branch rule counts only `origin` branches."],
      },
    ]);
  });

  it("formats a release as plain text", () => {
    const text = formatRelease(parseReleases(SAMPLE)[0]!);
    expect(text).toContain("Priozar 0.2.0 (2026-12-15)");
    expect(text).toContain("Added:\n  - A user profile");
  });
});

describe("the repository changelog", () => {
  it("has a release for the current version", async () => {
    const { readFile } = await import("node:fs/promises");
    const releases = parseReleases(await readFile("CHANGELOG.md", "utf8"));
    const { version } = JSON.parse(await readFile("package.json", "utf8"));
    expect(releases[0]?.version).toBe(version);
    expect(releases.map((release) => release.version)).toContain("0.1.0");
  });
});

describe("changelog command", () => {
  const startDirectory = process.cwd();

  it("shows the latest release by default", async () => {
    const output = capture();
    await expect(
      runChangelogCommand({ args: [], output, startDirectory }),
    ).resolves.toBe(EXIT_CODE.success);
    expect(output.stdout.mock.calls[0]?.[0]).toMatch(/^Priozar \d+\.\d+\.\d+/);
  });

  it("shows one release by version, with or without a leading v", async () => {
    const output = capture();
    await expect(
      runChangelogCommand({ args: ["v0.1.0"], output, startDirectory }),
    ).resolves.toBe(EXIT_CODE.success);
    expect(output.stdout.mock.calls[0]?.[0]).toContain("Priozar 0.1.0");
  });

  it("lists every release with --all", async () => {
    const output = capture();
    await runChangelogCommand({ args: ["--all"], output, startDirectory });
    const text = output.stdout.mock.calls[0]?.[0] as string;
    expect(text).toContain("Priozar 0.1.0");
    expect(text).not.toContain("Priozar 0.25.3");
  });

  it("prints JSON with --json", async () => {
    const output = capture();
    await runChangelogCommand({ args: ["--json"], output, startDirectory });
    expect(
      JSON.parse(output.stdout.mock.calls[0]?.[0] as string),
    ).toMatchObject({
      version: expect.any(String),
      sections: expect.any(Array),
    });
  });

  it("says which releases exist when the version is unknown", async () => {
    const output = capture();
    await expect(
      runChangelogCommand({ args: ["9.9.9"], output, startDirectory }),
    ).resolves.toBe(EXIT_CODE.notFound);
    expect(output.stderr.mock.calls[0]?.[0]).toContain("Releases:");
  });

  it("rejects anything that is not a version or a known flag", async () => {
    const output = capture();
    await expect(
      runChangelogCommand({ args: ["--nope"], output, startDirectory }),
    ).resolves.toBe(EXIT_CODE.usage);
  });
});

describe("pre-releases", () => {
  it("orders alpha, beta and rc before the release, by number", () => {
    const ordered = [
      "0.4.2",
      "0.4.3-alpha.1",
      "0.4.3-beta.2",
      "0.4.3-beta.10",
      "0.4.3-rc.1",
      "0.4.3",
      "0.4.4-beta.1",
    ];
    expect([...ordered].reverse().sort(compareVersions)).toEqual(ordered);
  });

  it("reads pre-release headings and keeps the releases below them", () => {
    const releases = parseReleases(
      "## [0.4.3] - 2027-01-03\n\n## [0.4.3-beta.1] - 2027-01-01\n\n## [0.4.2] - 2026-12-24\n",
    );
    expect(releases.map((release) => release.version)).toEqual([
      "0.4.3",
      "0.4.3-beta.1",
      "0.4.2",
    ]);
  });
});
