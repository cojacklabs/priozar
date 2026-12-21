import { describe, expect, it } from "vitest";
import { CLIENTS } from "../src/data/clients.js";
import {
  GUIDE_URL,
  LOCAL_MCP_COMMAND,
  MCP_URL,
  TRACKING_PROMPT,
} from "../src/data/site.js";
import { DOCS } from "../src/lib/docs.js";
import { distFiles, file, page, rootPackage } from "./dist.js";

describe("agent-readable files", () => {
  it("serves Markdown beside every guide and doc", () => {
    for (const client of CLIENTS)
      expect(file(`connect/${client.id}.md`)).toContain(
        client.settings[0]!.code,
      );
    for (const doc of DOCS)
      expect(file(`docs/${doc.slug}.md`)).toBe(doc.markdown);
    expect(file("connect.md")).toContain("does not remember projects");
  });

  it("lists only files that exist in llms.txt, with the version", () => {
    const text = file("llms.txt");
    expect(text).toContain(`v${rootPackage.version}`);
    const paths = [...text.matchAll(/\(https:\/\/priozar\.sh\/([^)]+)\)/g)].map(
      (match) => match[1]!,
    );
    expect(paths.length).toBeGreaterThanOrEqual(CLIENTS.length + DOCS.length);
    for (const path of paths) expect(distFiles()).toContain(path);
  });

  it("tells an agent how to set up, and what to ask first", () => {
    const markdown = file("agents.md");
    for (const text of [markdown, page("/agents").text]) {
      expect(text).toContain(MCP_URL);
      expect(text).toContain(LOCAL_MCP_COMMAND);
      expect(text).toContain("ask only one question");
      expect(text).toContain("Skip installation on success");
      expect(text).toMatch(/Environment[\s\S]*Connect[\s\S]*Verify/);
      for (const client of [
        "ChatGPT",
        "Claude",
        "Gemini",
        "Grok chat",
        "Perplexity",
      ])
        expect(file("connect.md")).toContain(client);
      expect(text).not.toContain(TRACKING_PROMPT);
      expect(text).not.toContain("npm install -g");
    }
    expect(markdown).toContain("Ask the user before installing");
    expect(markdown).toContain("does not remember projects");
    expect(page("/agents").text).toContain("Ask the user before installing");
  });

  it("links both guides and handles new, returning and hosted-only projects", () => {
    const agent = file("agents.md");
    const connect = file("connect.md");
    expect(agent).toContain(`${GUIDE_URL}/connect.md`);
    for (const path of [
      ...CLIENTS.map((c) => `connect/${c.id}`),
      "docs/quickstart",
      "docs/agent-setup",
      "docs/cli",
      "docs/cli/commands",
    ]) {
      expect(agent).toContain(`${GUIDE_URL}/${path}.md`);
      expect(file(path + ".md").length).toBeGreaterThan(0);
    }
    expect(connect).toContain(`${GUIDE_URL}/agents.md`);
    expect(connect).toContain("GitHub or ZIP plugin import");
    expect(connect).toContain("Add MCP by URL");
    expect(connect).toContain(
      "Meta AI: An end-user custom URL field is unverified",
    );
    for (const guide of [agent, connect]) {
      expect(guide).toContain(`${GUIDE_URL}/upgrade.md`);
      expect(guide).toContain("get_upgrade_guide");
      expect(guide).toContain("refresh the tool list");
      expect(guide).toContain("get_cli_reference with section upgrading");
      for (const term of [
        MCP_URL,
        LOCAL_MCP_COMMAND,
        "priozar_about",
        "project_status",
        "project_attach",
        "project_recap",
        "handoff",
      ])
        expect(guide).toContain(term);
      expect(guide).not.toContain("npm install -g");
    }
    expect(agent).toMatch(
      /New project[\s\S]*add_work[\s\S]*Existing project[\s\S]*resume_work/,
    );
    for (const { id } of CLIENTS)
      expect(connect).toContain(`${GUIDE_URL}/connect/${id}.md`);
  });

  it("publishes local memory tools in both formats and separates hosted setup", () => {
    for (const route of ["/agents", "/docs/cli", "/changelog"]) {
      for (const text of [
        page(route === "/docs/cli" ? "/docs" : route).text,
        file(route.slice(1) + ".md"),
      ]) {
        for (const tool of ["list_memory", "get_memory", "propose_memory"])
          expect(text).toContain(tool);
      }
    }
    expect(file("agents.md")).toContain("Verify with priozar_about");
    expect(file("agents.md")).toContain("Verify with project_status");
  });

  it("says what is recorded", () => {
    const text = page("/privacy").text.replace(/\s+/g, " ");
    expect(text).toContain(
      "time, route, status, duration, method and tool name",
    );
    expect(text).toContain("not log request bodies, headers or addresses");
    expect(text).toContain(
      "briefly keeps the caller's address in memory to limit request rates",
    );
    expect(text).toContain("may record addresses");
    expect(text).toContain("sets no cookies and has no analytics");
  });
});
