import { loadContentBundle } from "../src/content.js";
import { describe, expect, it } from "vitest";
import manifest from "../package.json" with { type: "json" };
import { PACKAGE_VERSION } from "../src/server.js";
import capabilities from "../src/capabilities.json" with { type: "json" };
import { anonymousToolNames } from "../src/standard.js";
import { createLocalTools } from "../src/local-tools.js";

describe("server build contract", () => {
  it("uses this package's release and registered tool sets", () => {
    expect(PACKAGE_VERSION).toBe(manifest.version);
    expect(anonymousToolNames(loadContentBundle()).sort()).toEqual(
      capabilities.public,
    );
    expect(
      createLocalTools({ projectDirectory: process.cwd() })
        .map((t) => t.name)
        .sort(),
    ).toEqual(capabilities.standalone);
  });
});
