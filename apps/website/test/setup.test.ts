import { describe, expect, it } from "vitest";
import {
  CHOICES,
  CLI_SWAP_NOTE,
  GUIDE_URL,
  KICKSTART_PROMPT,
  TRACKING_PROMPT,
} from "../src/data/site.js";
import { file, page } from "./dist.js";

const flat = (text: string) => text.replace(/\s+/g, " ");

describe("choosing a setup", () => {
  it("offers a full setup and a no-install setup", () => {
    expect(CHOICES.map((choice) => choice.id)).toEqual(["full", "no-install"]);
    const [full, noInstall] = CHOICES;
    const fullCommands = full!.steps.map((step) => step.command);
    expect(fullCommands).toContain("npm install -g @cojacklabs/priozar");
    expect(fullCommands).toContain("priozar check --install --agent claude");
    expect(fullCommands).toContain("claude mcp add priozar -- priozar mcp");
    expect(noInstall!.steps.map((step) => step.command)).toEqual([
      "claude mcp add priozar -- npx -y @cojacklabs/priozar mcp",
    ]);
  });

  it("keeps manual setup on the connect page", () => {
    const text = page("/connect").text;
    for (const choice of CHOICES) {
      expect(flat(text)).toContain(choice.title);
      expect(flat(text)).toContain(flat(choice.gets));
      for (const step of choice.steps) expect(text).toContain(step.command);
    }
  });

  it("says how to tell an agent to keep track", () => {
    expect(page("/connect").text).toContain(TRACKING_PROMPT);
    expect(file("connect.md")).not.toContain(TRACKING_PROMPT);
  });

  it("tells CLI users how to adapt the no-install settings", () => {
    for (const id of ["claude", "antigravity", "grok-build"]) {
      expect(flat(page(`/connect/${id}`).text)).toContain(CLI_SWAP_NOTE);
      expect(file(`connect/${id}.md`)).toContain(CLI_SWAP_NOTE);
    }
    expect(page("/connect/chatgpt").text).not.toContain(CLI_SWAP_NOTE);
  });
});

describe("getting started", () => {
  it("introduces project memory before the single prompt without scroll instructions", () => {
    const home = page("/").querySelector("main")!;
    expect(flat(home.text)).toMatch(
      /Priozar keeps your plan.*repository.*Paste this into AI to get started[.]/,
    );
    expect(home.text).not.toMatch(/scroll to read/i);
  });

  it("offers exactly one setup prompt without requiring scripts or a terminal", () => {
    const home = page("/");
    expect(home.querySelectorAll("pre").map((block) => block.text)).toEqual([
      KICKSTART_PROMPT,
    ]);
    expect(
      home
        .querySelector('pre[data-prompt] [role="region"][tabindex="0"]')
        ?.getAttribute("aria-label"),
    ).toBe("Priozar setup prompt");
    expect(home.querySelector("#connect")).toBeNull();
    expect(home.querySelector("h1")?.text).toBe(
      "Start a project or pick up where you left off.",
    );
    expect(KICKSTART_PROMPT).toBe(
      `Help me get started with the Priozar MCP. Use this as reference ${GUIDE_URL}/agents.md`,
    );
    expect(KICKSTART_PROMPT.match(/https?:\/\//g)).toHaveLength(1);
    const lines = home
      .querySelectorAll("pre .line")
      .map((line) => line.text.trim());
    expect(lines).toHaveLength(3);
    expect(lines[2]).toBe(`${GUIDE_URL}/agents.md`);
    const [first, second] = lines;
    expect(Math.abs(first!.length - second!.length)).toBeLessThanOrEqual(6);
    expect(home.querySelector('main a[href="/agents"]')).toBeTruthy();
  });
});

describe("header", () => {
  it("separates setup from CLI reference and commands", () => {
    const home = page("/");
    expect(home.querySelector('header a[href="/setup"]')!.text.trim()).toBe(
      "setup",
    );
    expect(home.querySelector('header a[href="/docs"]')!.text.trim()).toBe(
      "docs",
    );
    for (const [path, active] of Object.entries({
      "/setup": "Quickstart",
      "/setup/agent-setup": "Agent setup guide",
      "/docs": "CLI reference",
      "/docs/cli/commands": "CLI commands",
      "/docs/cli/status": "CLI commands",
    })) {
      const nav = page(path).querySelector(".doc-nav")!;
      expect(nav.querySelectorAll("a").map((a) => a.text.trim())).toEqual(
        path.startsWith("/setup")
          ? ["Quickstart", "Agent setup guide"]
          : ["CLI reference", "CLI commands"],
      );
      expect(nav.querySelector('[aria-current="page"]')!.text.trim()).toBe(
        active,
      );
    }
  });
});
