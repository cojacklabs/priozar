import { describe, expect, it } from "vitest";
import {
  CHOICES,
  CLI_SWAP_NOTE,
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

  it("explains both on the home page, the connect page and for agents", () => {
    const texts = [
      page("/").text,
      page("/connect").text,
      file("connect.md"),
      file("agents.md"),
    ];
    for (const text of texts)
      for (const choice of CHOICES) {
        expect(flat(text)).toContain(choice.title);
        expect(flat(text)).toContain(flat(choice.gets));
        for (const step of choice.steps) expect(text).toContain(step.command);
      }
  });

  it("says how to tell an agent to keep track", () => {
    expect(page("/").text).toContain(TRACKING_PROMPT);
    expect(file("agents.md")).toContain(TRACKING_PROMPT);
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
  it("shows the kickstart prompt on the home page above the setup choices", () => {
    expect(KICKSTART_PROMPT).toBe(
      "Use Priozar to manage this project. Check where things stand, then help me get started.",
    );
    const blocks = page("/")
      .querySelectorAll("pre")
      .map((pre) => pre.text);
    expect(blocks[0]).toBe(KICKSTART_PROMPT);
  });
});

describe("header", () => {
  it("has an install link that lands on the setup choices", () => {
    const home = page("/");
    const href = home
      .querySelector('header a[href*="#"]')!
      .getAttribute("href")!;
    expect(href).toBe("/#setup");
    expect(home.querySelector("#setup")).not.toBeNull();
  });
});
