import { describe, expect, it } from "vitest";
import { distFiles, file, page } from "./dist.js";

const pages = () =>
  distFiles()
    .filter((name) => name.endsWith(".html"))
    .map((name) =>
      name === "index.html" ? "/" : `/${name.slice(0, -".html".length)}`,
    );

describe("built site", () => {
  it("has no broken internal links", () => {
    const files = new Set(distFiles());
    const broken: string[] = [];
    for (const route of pages())
      for (const anchor of page(route).querySelectorAll("a[href^='/']")) {
        const path = anchor.getAttribute("href")!.split("#")[0]!.slice(1);
        const exists =
          path === "" || files.has(path) || files.has(`${path}.html`);
        if (!exists) broken.push(`${route} -> /${path}`);
      }
    expect(broken).toEqual([]);
  });

  it("has an icon on every page, so browsers do not request a missing one", () => {
    for (const route of pages())
      expect(
        page(route).querySelector('link[rel="icon"]')?.getAttribute("href"),
      ).toBe("/favicon.svg");
    expect(distFiles()).toContain("favicon.svg");
  });

  it("loads nothing from another origin", () => {
    const local = /^\/(?!\/)/;
    for (const route of pages())
      for (const element of page(route).querySelectorAll(
        "script, link[href], img[src]",
      )) {
        const address =
          element.getAttribute("src") ?? element.getAttribute("href");
        expect(address, `${route}: ${element.toString()}`).toMatch(local);
      }
    for (const name of distFiles().filter((n) => n.endsWith(".css")))
      expect(file(name)).not.toMatch(/url\(\s*["']?(https?:)?\/\/|@import/);
  });
});
