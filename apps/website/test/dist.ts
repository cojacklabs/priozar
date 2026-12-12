import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { parse, type HTMLElement } from "node-html-parser";

const dist = path.resolve(import.meta.dirname, "../dist");

export const rootPackage = JSON.parse(
  readFileSync(path.resolve(dist, "../../../package.json"), "utf8"),
) as { version: string };

/** A built file, by its path inside dist. */
export function file(name: string): string {
  return readFileSync(path.join(dist, name), "utf8");
}

/** The built HTML served for a route such as "/" or "/connect/claude". */
export function page(route: string): HTMLElement {
  return parse(file(route === "/" ? "index.html" : `${route.slice(1)}.html`), {
    blockTextElements: { script: true, style: true },
  });
}

export function distFiles(): string[] {
  return readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path.relative(dist, path.join(entry.parentPath, entry.name)),
    );
}
