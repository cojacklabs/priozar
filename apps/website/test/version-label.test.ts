import { describe, expect, it } from "vitest";
import { versionLabel } from "../src/data/site.ts";
import { page, rootPackage } from "./dist.js";

const COMMIT = "1fb8de2a9c3d4e5f60718293a4b5c6d7e8f90a1b";

describe("footer version label", () => {
  it("adds the short commit on a beta or staging build", () => {
    expect(versionLabel("0.3.0", "staging", COMMIT)).toBe("v0.3.0 (1fb8de2)");
    expect(versionLabel("0.3.0", "pr-12", COMMIT)).toBe("v0.3.0 (1fb8de2)");
  });

  it("shows the version alone in production", () => {
    expect(versionLabel("0.3.0", "production", COMMIT)).toBe("v0.3.0");
    expect(versionLabel("0.3.0", "Production", COMMIT)).toBe("v0.3.0");
  });

  it("shows the version alone when the environment or commit is unknown", () => {
    expect(versionLabel("0.3.0", undefined, COMMIT)).toBe("v0.3.0");
    expect(versionLabel("0.3.0", "", COMMIT)).toBe("v0.3.0");
    expect(versionLabel("0.3.0", "staging", undefined)).toBe("v0.3.0");
    expect(versionLabel("0.3.0", "staging", "not-a-commit")).toBe("v0.3.0");
  });

  it("leaves the changelog anchor on the version, whatever the label", () => {
    const link = page("/").querySelector("footer a.mono");
    expect(link?.getAttribute("href")).toBe(
      `/changelog#v${rootPackage.version.replaceAll(".", "-")}`,
    );
  });
});

describe("website Dockerfile build arguments", () => {
  it("declares the Railway values the footer reads", async () => {
    const { readFileSync } = await import("node:fs");
    const dockerfile = readFileSync(
      `${import.meta.dirname}/../Dockerfile`,
      "utf8",
    );
    expect(dockerfile).toMatch(/^ARG RAILWAY_ENVIRONMENT_NAME$/m);
    expect(dockerfile).toMatch(/^ARG RAILWAY_GIT_COMMIT_SHA$/m);
  });
});
