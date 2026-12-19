import { describe, expect, it } from "vitest";
import { file, page, rootPackage } from "./dist.js";

describe("changelog page", () => {
  it("lists the current release first, with its date", () => {
    const sections = page("/changelog").querySelectorAll("main section");
    expect(sections.length).toBeGreaterThan(1);
    expect(sections[0]?.getAttribute("id")).toBe(
      `v${rootPackage.version.replaceAll(".", "-")}`,
    );
    expect(sections[0]?.text).toContain(rootPackage.version);
    expect(
      sections[0]?.querySelector("time")?.getAttribute("datetime"),
    ).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("stops at Priozar 0.1.0 and leaves the AutoForge history out", () => {
    const ids = page("/changelog")
      .querySelectorAll("main section")
      .map((section) => section.getAttribute("id"));
    expect(ids).toContain("v0-1-0");
    expect(ids).not.toContain("v0-25-3");
  });

  it("points at the terminal command and the plain-text copy", () => {
    const html = file("changelog.html");
    expect(html).toContain("priozar changelog");
    expect(html).toContain("/changelog.md");
  });

  it("is in the footer, the sitemap and llms.txt", () => {
    expect(page("/").querySelector("footer a[href='/changelog']")).toBeTruthy();
    expect(file("sitemap.xml")).toContain("https://priozar.sh/changelog<");
    expect(file("llms.txt")).toContain("https://priozar.sh/changelog.md");
  });

  it("links the footer version to that release in the changelog", () => {
    const anchor = `v${rootPackage.version.replaceAll(".", "-")}`;
    for (const route of ["/", "/changelog", "/privacy"]) {
      const link = page(route).querySelector("footer a.mono");
      expect(link?.getAttribute("href")).toBe(`/changelog#${anchor}`);
      // Only the version is the link; the name is plain text beside it.
      expect(link?.text).toBe(`v${rootPackage.version}`);
      expect(link?.parentNode.text.replace(/\s+/g, " ").trim()).toBe(
        `priozar v${rootPackage.version}`,
      );
      expect(
        page(route)
          .querySelectorAll("footer a")
          .some((anchor) => anchor.text.includes("priozar")),
      ).toBe(false);
    }
    expect(page("/changelog").querySelector(`section#${anchor}`)).toBeTruthy();
  });

  it("serves the same releases as Markdown", () => {
    const markdown = file("changelog.md");
    expect(markdown).toContain("# Priozar changelog");
    expect(markdown).toContain(`## ${rootPackage.version} (`);
  });
});

describe("footer credit line", () => {
  it("credits CoJack Labs on every page, as a new-tab link", () => {
    for (const route of [
      "/",
      "/changelog",
      "/privacy",
      "/connect",
      "/agents",
      "/404",
    ]) {
      const credit = page(route).querySelector("footer .credit");
      expect(credit?.text.replace(/\s+/g, " ").trim()).toBe(
        "Developed by CoJack Labs",
      );
      const link = credit?.querySelector("a");
      expect(link?.text).toBe("CoJack Labs");
      expect(link?.getAttribute("href")).toBe("https://cojacklabs.com");
      expect(link?.getAttribute("target")).toBe("_blank");
      expect(link?.getAttribute("rel")).toBe("noopener");
    }
  });

  it("leaves the rest of the footer as it was", () => {
    const footer = page("/").querySelector("footer")!;
    expect(
      footer.querySelectorAll("a").map((link) => link.getAttribute("href")),
    ).toEqual([
      `/changelog#v${rootPackage.version.replaceAll(".", "-")}`,
      "/changelog",
      "/privacy",
      "https://github.com/cojacklabs/priozar",
      "https://cojacklabs.com",
    ]);
  });
});
