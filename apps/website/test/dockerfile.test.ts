import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const app = path.resolve(import.meta.dirname, "..");
const root = path.resolve(app, "../..");

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(astro|ts)$/.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
}

describe("website Dockerfile", () => {
  it("copies every repository path the site imports from outside the app", () => {
    const dockerfile = readFileSync(path.join(app, "Dockerfile"), "utf8");
    const copied = [...dockerfile.matchAll(/^COPY (?!--)(\S+) /gm)].map(
      (match) => match[1]!.replace(/\/$/, ""),
    );
    const needed = new Set<string>();
    for (const file of sourceFiles(path.join(app, "src"))) {
      const source = readFileSync(file, "utf8");
      for (const match of source.matchAll(
        /from\s+["']((?:\.\.\/)+[^"']+?)(?:\?raw)?["']/g,
      )) {
        const target = path.resolve(path.dirname(file), match[1]!);
        if (target.startsWith(app) || !target.startsWith(root)) continue;
        needed.add(path.relative(root, target));
      }
    }
    expect(needed.size).toBeGreaterThan(0);
    for (const target of needed)
      expect(
        copied.some(
          (entry) => target === entry || target.startsWith(`${entry}/`),
        ),
        `${target} is imported by the site but not copied by the Dockerfile`,
      ).toBe(true);
  });
});
