import { describe, expect, it, vi } from "vitest";
import { addCopyButtons } from "../src/lib/copy.js";
import { distFiles, file, page } from "./dist.js";

function fakeDocument(text: string) {
  const added: unknown[] = [];
  const element = () => {
    const listeners: Record<string, () => unknown> = {};
    return {
      textContent: "",
      innerHTML: "",
      title: "",
      className: "",
      type: "",
      children: [] as unknown[],
      attributes: {} as Record<string, string>,
      setAttribute(name: string, value: string) {
        this.attributes[name] = value;
      },
      append(...nodes: unknown[]) {
        this.children.push(...nodes);
      },
      addEventListener(name: string, run: () => unknown) {
        listeners[name] = run;
      },
      click: () => listeners["click"]!(),
    };
  };
  const block = {
    textContent: text,
    hasAttribute: () => false,
    replaceWith: (node: unknown) => added.push(node),
  };
  const root = {
    querySelectorAll: () => [block],
    createElement: element,
  };
  return { root, block, added };
}

function setUp(
  writeText: (text: string) => Promise<void>,
  text = "priozar recap\n",
) {
  const { root, block, added } = fakeDocument(text);
  addCopyButtons(root as never, { writeText });
  const wrapper = added[0] as ReturnType<typeof root.createElement>;
  const [kept, button] = wrapper.children as [unknown, typeof wrapper];
  return { block, kept, button };
}

/** What a sighted reader sees, and what the button is called. */
const shown = (button: { innerHTML: string; title: string }) => ({
  icon: /data-icon="(\w+)"/.exec(button.innerHTML)?.[1],
  name: /<span class="sr-only">([^<]*)<\/span>/.exec(button.innerHTML)?.[1],
  title: button.title,
});

describe("copy buttons", () => {
  it("copies each Quickstart install command independently", async () => {
    const group = page("/docs/quickstart").querySelector(
      ".panel.install-options",
    )!;
    const panels = group.querySelectorAll(".client");
    expect(panels.map((panel) => panel.querySelector("h3")!.text)).toEqual([
      "npm",
      "yarn",
      "pnpm",
      "bun",
    ]);
    for (const panel of panels) {
      const blocks = panel.querySelectorAll("pre");
      expect(blocks).toHaveLength(2);
      for (const block of blocks)
        expect(
          block.textContent.startsWith(panel.querySelector("h3")!.text + " "),
        ).toBe(true);
    }
    const blocks = group.querySelectorAll("pre");
    for (const command of [
      "npm install --global @cojacklabs/priozar",
      "yarn global add @cojacklabs/priozar",
      "pnpm add --global @cojacklabs/priozar",
      "bun add --global @cojacklabs/priozar",
      "npm install --save-dev @cojacklabs/priozar",
      "yarn add --dev @cojacklabs/priozar",
      "pnpm add --save-dev @cojacklabs/priozar",
      "bun add --dev @cojacklabs/priozar",
    ]) {
      const block = blocks.find((item) => item.textContent.includes(command));
      expect(block, command).toBeDefined();
      const writeText = vi.fn(async () => {});
      const { button } = setUp(writeText, block!.textContent);
      await button.click();
      expect(writeText).toHaveBeenCalledExactlyOnceWith(command);
    }
  });

  it("puts a button beside each block and copies its text", async () => {
    const writeText = vi.fn(async () => {});
    const { block, kept, button } = setUp(writeText);
    expect(kept).toBe(block);
    expect(shown(button)).toEqual({
      icon: "copy",
      name: "Copy",
      title: "Copy",
    });
    expect(button.type).toBe("button");
    await button.click();
    expect(writeText).toHaveBeenCalledWith("priozar recap");
    expect(shown(button)).toEqual({
      icon: "check",
      name: "Copied",
      title: "Copied",
    });
  });

  it("says so when the browser refuses to copy", async () => {
    const { button } = setUp(async () => {
      throw new Error("denied");
    });
    await button.click();
    expect(shown(button)).toMatchObject({
      icon: "cross",
      name: "Copy failed",
    });
  });

  it("is loaded on every page as a file the security policy allows", () => {
    const pages = distFiles().filter((name) => name.endsWith(".html"));
    for (const name of pages) {
      const route =
        name === "index.html" ? "/" : `/${name.slice(0, -".html".length)}`;
      const sources = page(route)
        .querySelectorAll('script:not([type="application/ld+json"])')
        .map((script) => script.getAttribute("src"));
      expect(sources, route).not.toContain(undefined);
      expect(
        sources.some((src) => file(src!.slice(1)).includes("Copy failed")),
        route,
      ).toBe(true);
    }
  });
});
