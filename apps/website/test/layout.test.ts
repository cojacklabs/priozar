import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { page, rootPackage } from "./dist.js";

const read = (name: string) =>
  readFileSync(path.resolve(import.meta.dirname, "..", name), "utf8");

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (light + 0.05) / (dark + 0.05);
}

describe("layout", () => {
  it("shows the npm package version in the footer", () => {
    expect(page("/").querySelector("footer")!.text).toContain(
      `v${rootPackage.version}`,
    );
  });

  it("keeps the footer at the bottom of the viewport on short pages", () => {
    const css = read("src/styles/theme.css").replace(/\s+/g, " ");
    expect(css).toMatch(
      /body \{[^}]*display: flex;[^}]*flex-direction: column;[^}]*min-height: 100dvh;/,
    );
    expect(css).toMatch(/main \{ flex: 1 0 auto; \}/);
    expect(css).toMatch(/html \{ background: var\(--background\); \}/);
    const body = page("/").querySelector("body")!;
    const children = body.childNodes
      .filter((node) => "tagName" in node)
      .map((node) => (node as { tagName: string }).tagName);
    expect(children.slice(0, 3)).toEqual(["HEADER", "MAIN", "FOOTER"]);
  });

  it("keeps text at 4.5:1 on both surfaces, using the approved colours", () => {
    const css = read("src/styles/theme.css").toUpperCase();
    const text = ["#FAF9FF", "#C9C4EA", "#00F5FF"];
    const surfaces = ["#0B0326", "#150837"];
    const accents = ["#FF008C", "#8B00FF", "#008CFF"];
    for (const colour of [...text, ...surfaces, ...accents])
      expect(css).toContain(colour);
    for (const fg of text)
      for (const bg of surfaces)
        expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    // Text on the cyan buttons and tabs.
    expect(contrast("#0B0326", "#00F5FF")).toBeGreaterThanOrEqual(4.5);
  });

  it("rebuilds when the docs or the root version change", () => {
    const turbo = JSON.parse(read("turbo.json")) as {
      tasks: { build: { inputs: string[] } };
    };
    expect(turbo.tasks.build.inputs).toEqual(
      expect.arrayContaining([
        "$TURBO_DEFAULT$",
        "$TURBO_ROOT$/package.json",
        "$TURBO_ROOT$/docs/QUICKSTART.md",
        "$TURBO_ROOT$/docs/PRIOZAR_CLI_REFERENCE.md",
        "$TURBO_ROOT$/docs/cli/*.md",
        "$TURBO_ROOT$/docs/PRIOZAR_AGENT_SETUP_GUIDE.md",
      ]),
    );
  });
});
