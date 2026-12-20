import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { main } from "../../src/cli/index.js";
import { createProjectTools } from "../../src/mcp/tools.js";

let project = "";
let home = "";

beforeAll(async () => {
  project = await mkdtemp(path.join(tmpdir(), "priozar-mcp-project-"));
  home = await mkdtemp(path.join(tmpdir(), "priozar-mcp-home-"));
  execFileSync("git", ["init", "-q"], { cwd: project });
  vi.stubEnv("HOME", home);
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await rm(project, { recursive: true, force: true });
  await rm(home, { recursive: true, force: true });
});

async function call(
  name: string,
  input: Record<string, unknown> = {},
  directory = project,
) {
  const tool = createProjectTools(directory, main).find(
    (item) => item.name === name,
  );
  if (!tool) throw new Error(`No tool ${name}`);
  const parsed = z.object(tool.inputShape).strict().parse(input);
  return tool.run(parsed);
}

const idIn = (text: string) => /Added \w+ (\S+)/.exec(text)![1]!;

describe("project tools", () => {
  it("offers the eighteen tools and marks the ones that change files", () => {
    const tools = createProjectTools(project, main);
    const writing = tools
      .filter((tool) => tool.writes)
      .map((tool) => tool.name);
    const reading = tools
      .filter((tool) => !tool.writes)
      .map((tool) => tool.name);
    expect(writing.sort()).toEqual([
      "add_work",
      "build_context",
      "finish_work",
      "pause_work",
      "project_attach",
      "propose_memory",
      "propose_profile_exception",
      "quality_gate",
      "record_decision",
      "resume_work",
      "start_work",
    ]);
    expect(reading.sort()).toEqual([
      "check_path",
      "explain_why",
      "get_memory",
      "list_memory",
      "profile_audit",
      "project_recap",
      "project_status",
    ]);
  });

  it("points an unattached project at project_attach", async () => {
    expect(await call("project_status")).toContain("project_attach");
  });

  it("runs a project from attach to finished work", async () => {
    const stdout = vi.spyOn(process.stdout, "write");
    const log = vi.spyOn(console, "log");

    expect(await call("project_attach")).toContain("Attached Priozar");
    const feature = idIn(
      await call("add_work", {
        kind: "feature",
        name: "Search",
        description: "Find things.",
      }),
    );
    const phase = idIn(
      await call("add_work", {
        kind: "phase",
        name: "Index",
        description: "Build the index.",
        featureId: feature,
      }),
    );
    const task = idIn(
      await call("add_work", {
        kind: "task",
        name: "Tokens",
        description: "Split words.",
        phaseId: phase,
        include: ["src/**"],
      }),
    );
    expect(await call("start_work", { kind: "task", id: task })).toContain(
      "Started task",
    );
    expect(await call("build_context")).toContain(task);
    expect(await call("check_path", { path: "src/a.ts" })).not.toContain(
      "exit code",
    );
    expect(await call("pause_work", { reason: "Lunch." })).toContain("Paused");
    expect(await call("resume_work", { kind: "task", id: task })).toContain(
      "Resumed",
    );
    expect(
      await call("record_decision", {
        statement: "Split on spaces",
        reasoning: "Simple.",
        consequences: ["No stemming."],
        scope: ["search"],
        keywords: ["tokens"],
        relatedWork: [task],
      }),
    ).toContain("Recorded decision");
    expect(await call("explain_why", { query: "tokens" })).toContain(
      "Split on spaces",
    );
    expect(await call("quality_gate")).toEqual(expect.any(String));
    expect(await call("finish_work")).toContain("Completed task");
    expect(await call("project_recap")).not.toContain("exit code");
    expect(await call("project_status")).toContain("completed=1");

    expect(stdout).not.toHaveBeenCalled();
    expect(log).not.toHaveBeenCalled();
    stdout.mockRestore();
    log.mockRestore();
  });

  it("does not mistake the home registry for an attached project", async () => {
    for (const name of ["plain", "repo"]) {
      const other = path.join(home, name);
      await mkdir(other);
      if (name === "repo") execFileSync("git", ["init", "-q"], { cwd: other });
      expect(await call("project_status", {}, other)).toContain(
        "project_attach",
      );
    }
  });

  it("serves a subdirectory of an attached project", async () => {
    const inner = path.join(project, "src");
    await mkdir(inner, { recursive: true });
    expect(await call("project_status", {}, inner)).toContain("completed=1");
  });

  it("sends a linked worktree to the main checkout", async () => {
    const git = (...args: string[]) =>
      execFileSync(
        "git",
        ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args],
        { cwd: project },
      );
    git("commit", "-q", "--allow-empty", "-m", "start");
    const worktree = path.join(home, "wt");
    git("worktree", "add", "-q", worktree);
    const main_ = await realpath(project);
    for (const name of ["project_status", "project_attach"]) {
      const answer = await call(name, {}, worktree);
      expect(answer).toContain("worktree");
      expect(answer).toContain(main_);
      expect(answer).not.toContain("Attached Priozar");
    }
  });

  it("refuses a value that would be read as an option", async () => {
    const before = await readFile(
      path.join(project, ".priozar/state/work.json"),
      "utf8",
    );
    await expect(async () =>
      call("add_work", {
        kind: "feature",
        name: "--project /etc",
        description: "x",
      }),
    ).rejects.toThrow();
    expect(
      await readFile(path.join(project, ".priozar/state/work.json"), "utf8"),
    ).toBe(before);
  });

  it("refuses a path outside the project", async () => {
    await expect(async () =>
      call("check_path", { path: "../secret" }),
    ).rejects.toThrow(/project/);
  });
});
