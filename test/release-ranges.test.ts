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
