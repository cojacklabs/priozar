import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

type Manifest = {
  name: string;
  version: string;
  dependencies?: Record<string, string>;
};

const read = (file: string): Manifest =>
  JSON.parse(
    readFileSync(fileURLToPath(new URL(`../${file}`, import.meta.url)), "utf8"),
  ) as Manifest;

// The release workflow refuses a tag when these ranges are not exactly
// ^<version>, so this fails in the pull request instead of at release time.
describe("public package ranges", () => {
  const root = read("package.json");
  const protocol = read("packages/protocol/package.json");
  const core = read("packages/core/package.json");
  const sdk = read("packages/sdk/package.json");
  const mcp = read("packages/mcp/package.json");

  it("move together as one version", () => {
    for (const manifest of [protocol, core, sdk, mcp])
      expect(manifest.version, manifest.name).toBe(root.version);
  });

  it("name the current version of each Priozar package they need", () => {
    const needs: [Manifest, Manifest][] = [
      [core, protocol],
      [sdk, protocol],
      [sdk, core],
      [root, protocol],
      [root, core],
      [root, sdk],
    ];
    for (const [pkg, dependency] of needs)
      expect(
        pkg.dependencies?.[dependency.name],
        `${pkg.name} -> ${dependency.name}`,
      ).toBe(`^${dependency.version}`);
  });
});

// npm refuses to publish with provenance when this does not match the
// repository that built the package, and it does so only at release time.
describe("public package repository fields", () => {
  const manifests: [string, string | undefined][] = [
    ["package.json", undefined],
    ["packages/protocol/package.json", "packages/protocol"],
    ["packages/core/package.json", "packages/core"],
    ["packages/sdk/package.json", "packages/sdk"],
    ["packages/mcp/package.json", "packages/mcp"],
  ];

  it("name the GitHub repository, and the folder for each workspace package", () => {
    for (const [file, directory] of manifests) {
      const manifest = read(file) as Manifest & {
        repository?: { type?: string; url?: string; directory?: string };
      };
      expect(manifest.repository?.type, file).toBe("git");
      expect(manifest.repository?.url, file).toBe(
        "git+https://github.com/cojacklabs/priozar.git",
      );
      expect(manifest.repository?.directory, file).toBe(directory);
    }
  });
});
