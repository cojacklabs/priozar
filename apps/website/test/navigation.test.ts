import { describe, expect, it, vi } from "vitest";
import { enhancePage } from "../src/lib/navigation.js";
import { distFiles, page } from "./dist.js";

describe("client navigation", () => {
  it("opts every HTML page into routing with a swap fallback", () => {
    for (const file of distFiles().filter((name) => name.endsWith(".html"))) {
      const route = file === "index.html" ? "/" : "/" + file.slice(0, -5);
      const html = page(route);
      expect(
        html.querySelector('meta[name="astro-view-transitions-enabled"]'),
        route,
      ).toBeTruthy();
      expect(
        html
          .querySelector('meta[name="astro-view-transitions-fallback"]')
          ?.getAttribute("content"),
        route,
      ).toBe("swap");
    }
  });

  it("wires each fresh body once and leaves raw documents to the browser", () => {
    const links = ["/agents.md", "/llms.txt", "/setup"].map((pathname) => ({
      pathname,
      setAttribute: vi.fn(),
    }));
    const panels = [{ hidden: false }, { hidden: false }];
    const buttons = panels.map(() => ({
      setAttribute: vi.fn(),
      addEventListener: vi.fn(),
    }));
    const group = {
      querySelectorAll: () => panels,
      querySelector: () => ({ querySelectorAll: () => buttons }),
      classList: { add: vi.fn() },
    };
    const root = {
      body: {},
      querySelectorAll: (selector: string) =>
        selector === "a[href]" ? links : selector === "pre" ? [] : [group],
    };
    const load = () =>
      enhancePage(root as unknown as Document, { writeText: vi.fn() });
    load();
    load();
    for (const link of links.slice(0, 2))
      expect(link.setAttribute).toHaveBeenCalledExactlyOnceWith(
        "data-astro-reload",
        "",
      );
    expect(links[2]!.setAttribute).not.toHaveBeenCalled();
    expect(buttons[1]!.addEventListener).toHaveBeenCalledTimes(1);
    expect(panels.map((p) => p.hidden)).toEqual([false, true]);
    buttons[1]!.addEventListener.mock.calls[0]![1]();
    expect(panels.map((p) => p.hidden)).toEqual([true, false]);
    root.body = {};
    load();
    expect(group.classList.add).toHaveBeenCalledTimes(2);
    expect(panels.map((p) => p.hidden)).toEqual([false, true]);
  });
});
