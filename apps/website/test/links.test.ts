import { describe, expect, it } from "vitest";
import { distFiles, file, page } from "./dist.js";

const pages = () =>
  distFiles()
    .filter((name) => name.endsWith(".html"))
    .map((name) =>
      name === "index.html" ? "/" : `/${name.slice(0, -".html".length)}`,
    );

describe("built site", () => {
  it("links the header to the repository in a separate tab", () => {
    for (const route of pages()) {
      const link = page(route).querySelector("header .github-link")!;
      expect(link.getAttribute("href")).toBe(
        "https://github.com/cojacklabs/priozar",
      );
      expect(link.getAttribute("target")).toBe("_blank");
      expect(link.getAttribute("rel")).toContain("noopener");
      expect(link.getAttribute("aria-label")).toContain("GitHub");
    }
  });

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

  it("has no link to a missing section", () => {
    const broken: string[] = [];
    for (const route of pages())
      for (const anchor of page(route).querySelectorAll("a[href*='#']")) {
        const [target, id] = anchor.getAttribute("href")!.split("#");
        if (!id || !target!.startsWith("/docs/")) continue;
        if (!page(target!).querySelector(`[id="${id}"]`))
          broken.push(`${route} -> ${target}#${id}`);
      }
    expect(broken).toEqual([]);
  });

  it("uses the supplied logo for the icons and the header", () => {
    for (const route of pages()) {
      const html = page(route);
      const href = (rel: string) =>
        html.querySelector(`link[rel="${rel}"]`)?.getAttribute("href");
      expect(href("icon")).toBe("/favicon.png");
      expect(href("apple-touch-icon")).toBe("/apple-touch-icon.png");
      expect(html.querySelector("header img")?.getAttribute("src")).toBe(
        "/logo.png",
      );
    }
    for (const name of [
      "favicon.ico",
      "favicon.png",
      "apple-touch-icon.png",
      "logo.png",
    ])
      expect(distFiles()).toContain(name);
  });

  it("loads nothing from another origin", () => {
    const local = /^\/(?!\/)/;
    for (const route of pages())
      for (const element of page(route).querySelectorAll(
        'script:not([type="application/ld+json"]), link[href]:not([rel="canonical"]), img[src]',
      )) {
        const address =
          element.getAttribute("src") ?? element.getAttribute("href");
        expect(address, `${route}: ${element.toString()}`).toMatch(local);
      }
    for (const name of distFiles().filter((n) => n.endsWith(".css")))
      expect(file(name)).not.toMatch(/url\(\s*["']?(https?:)?\/\/|@import/);
  });
});
