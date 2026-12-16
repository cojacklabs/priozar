import { readFile } from "node:fs/promises";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { createFixture, type Fixture } from "./profile-helpers.js";

/**
 * The profile is the user's own. Priozar ships no standards of any
 * organization, so no tenant is ever shown another's rules.
 */
const ORGANIZATION_STANDARDS = /workos|cojack standard/i;

let f: Fixture | undefined;
afterEach(async () => {
  await f?.cleanup();
  f = undefined;
});

describe("the profile ships no built-in standards", () => {
  it("starts empty", async () => {
    f = await createFixture();
    await f.run(["init"]);
    await f.run(["show"]);
    expect(f.out.join("\n")).not.toMatch(ORGANIZATION_STANDARDS);
    expect(f.out.join("\n")).toContain('"rules": []');
  });

  it.each([
    "docs/PRIOZAR_CLI_REFERENCE.md",
    "docs/superpowers/specs/2026-12-14-power-user-profile-design.md",
    "packages/mcp/content/bundle.json",
  ])("keeps one organization's standards out of %s", async (file) => {
    const text = await readFile(path.join(process.cwd(), file), "utf8");
    expect(text).not.toMatch(ORGANIZATION_STANDARDS);
    expect(text).not.toContain('"anyOf": ["expo"]');
  });
});
