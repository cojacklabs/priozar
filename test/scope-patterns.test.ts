import { describe, expect, it } from "vitest";

import { matchesRepositoryPattern } from "../src/core/patterns.js";

describe("scope patterns", () => {
  it("matches a path under the state directory", () => {
    expect(
      matchesRepositoryPattern(".priozar/state/work.json", ".priozar/state/**"),
    ).toBe(true);
  });

  it("still enforces the rest of the pattern", () => {
    expect(
      matchesRepositoryPattern(
        ".priozar/state/work.json",
        ".priozar/artifacts/**",
      ),
    ).toBe(false);
  });

  it("does not match look-alike or nested names", () => {
    expect(matchesRepositoryPattern(".priozar-notes/a.md", ".priozar/**")).toBe(
      false,
    );
    expect(matchesRepositoryPattern("src/.priozar/a.md", ".priozar/**")).toBe(
      false,
    );
  });

  it("leaves ordinary patterns untouched", () => {
    expect(matchesRepositoryPattern("src/a.ts", "src/**")).toBe(true);
    expect(matchesRepositoryPattern("docs/a.md", "src/**")).toBe(false);
  });
});
