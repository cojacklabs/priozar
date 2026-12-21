import { describe, expect, it } from "vitest";
import { file, page, rootPackage } from "./dist.js";

describe("upgrade page", () => {
  it("lists every release's actions and names the latest", () => {
    const html = page("/upgrade");
    expect(html.text).toContain(`The latest release is ${rootPackage.version}`);
    expect(html.text).toContain("Required");
    expect(html.text).toContain("priozar upgrade");
    expect(html.querySelectorAll("h3").length).toBeGreaterThanOrEqual(5);
  });

  it("has a plain-text copy, a sitemap entry and an llms.txt line", () => {
    expect(file("upgrade.md")).toContain("# Upgrading Priozar");
    expect(file("upgrade.md")).toContain("get_upgrade_guide");
    expect(file("sitemap.xml")).toContain("https://priozar.sh/upgrade<");
    expect(file("llms.txt")).toContain("https://priozar.sh/upgrade.md");
  });

  it("leaves the footer as it was", () => {
    expect(page("/").querySelector("footer a[href='/upgrade']")).toBeNull();
  });

  it("puts the upgrade line in the tracking prompt", () => {
    expect(page("/connect").text).toContain("run `priozar upgrade`");
  });
});
