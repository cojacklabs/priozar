import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { ClaudeAgentAdapter } from "../src/agents/claude.js";
import { CANONICAL_AGENT_CONTEXT_PATH } from "../src/agents/context.js";
import { initializeProject } from "../src/commands/init.js";

const temporaryDirectories: string[] = [];

async function createProject(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "priozar-default-"));
  temporaryDirectories.push(root);
  await mkdir(path.join(root, ".git"));
  return root;
}

afterEach(async () => {
  await Promise.all(
    temporaryDirectories
      .splice(0)
      .map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe("new projects use the Priozar state directory", () => {
  it("init creates .priozar", async () => {
    const root = await createProject();
    const inspection = await initializeProject({ projectRoot: root });
    expect(inspection.status).toBe("current");
    expect(path.basename(inspection.directory)).toBe(".priozar");
    await expect(
      readFile(path.join(root, ".priozar", "config.json"), "utf8"),
    ).resolves.toContain("schemaVersion");
  });
});

describe("agent instructions name the directory the project really uses", () => {
  it("points a new project at .priozar", async () => {
    const root = await createProject();
    await initializeProject({ projectRoot: root });
    expect(CANONICAL_AGENT_CONTEXT_PATH).toBe(".priozar/context/current.md");
    await new ClaudeAgentAdapter({ temporaryId: () => "t" }).setup({
      projectRoot: root,
    });
    const text = await readFile(path.join(root, "CLAUDE.md"), "utf8");
    expect(text).toContain(".priozar/context/current.md");
  });
});
