import { spawnSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { runOnboardCommand } from "../src/commands/onboard.js";
import { createDefaultConfig } from "../src/core/config.js";
import { EXIT_CODE } from "../src/core/errors.js";
import { createInitialWorkState } from "../src/state/kernel.js";
import { createInitialOrchestrationState } from "../src/orchestration/store.js";

let root: string;
const stamp = "2026-12-21T00:00:00.000Z";
const envelope = (data: unknown) => ({
  schemaVersion: 1,
  revision: 1,
  updatedAt: stamp,
  data,
});
const config = createDefaultConfig("7017fe1c-8174-4f40-b4a6-e3c2238a69d8");
async function put(file: string, data: unknown) {
  const dest = path.join(root, file);
  await mkdir(path.dirname(dest), { recursive: true });
  await writeFile(dest, typeof data === "string" ? data : JSON.stringify(data));
}
async function run(args: string[] = []) {
  const out: string[] = [],
    err: string[] = [];
  const code = await runOnboardCommand({
    args,
    startDirectory: root,
    output: { stdout: (m) => out.push(m), stderr: (m) => err.push(m) },
  });
  return { code, text: out.join("\n"), errors: err.join("\n") };
}
beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "onboard-"));
  await put(".priozar/config.json", config);
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});
it("runs from a subdirectory without creating session files or changing state", async () => {
  await put("README.md", "# Example\n\nCoordinate field inspections.");
  await put(".priozar/state/work.json", envelope(createInitialWorkState()));
  await mkdir(path.join(root, "sub"));
  const snapshot = async () =>
    Promise.all(
      (await readdir(root, { recursive: true }))
        .sort()
        .map(async (f) => [
          f,
          await readFile(path.join(root, f), "utf8").catch(() => null),
        ]),
    );
  const before = await snapshot();
  const cli = spawnSync(
    process.execPath,
    [path.resolve("dist/cli.js"), "onboard"],
    { cwd: path.join(root, "sub"), encoding: "utf8" },
  );
  expect(cli.status, cli.stderr).toBe(0);
  expect(cli.stdout).toContain("Coordinate field inspections.");
  expect(cli.stdout).toContain("No open tasks");
  expect(cli.stdout).toContain("No readable project profile");
  expect(cli.stdout).toContain("No stack evidence");
  expect(await snapshot()).toEqual(before);
});
it("uses approved discovery and respects later vision updates", async () => {
  const discovery = {
    approved: false,
    vision: "Earlier goal",
    problem: "Problem",
    users: ["Team"],
    useCases: ["Review"],
  };
  await put(".priozar/bootstrap/discovery.json", discovery);
  await put("package.json", { description: "Package purpose" });
  expect((await run()).text).toContain("package.json — Package purpose");
  await put(
    "VISION.md",
    "## Purpose\nRepository goal\n## Problem\nPrivate details",
  );
  expect((await run()).text).toContain("VISION.md — Repository goal");
  await put(".priozar/bootstrap/discovery.json", {
    ...discovery,
    approved: true,
  });
  expect((await run()).text).toContain("Approved discovery — Earlier goal");
  await put(
    "VISION.md",
    "### Purpose Update\nNew goal\n### Problem Update\nPrivate details",
  );
  const { text } = await run();
  expect(text).toContain("New goal");
  expect(text).not.toMatch(/Private details|Earlier goal/);
});
it("distinguishes applicable profile guidance, approved exceptions and observed dependencies", async () => {
  const rule = {
    id: "team.review",
    statement: "Review each patch",
    level: "must",
    appliesWhen: "always",
    check: { kind: "manual" },
  };
  await put(".priozar/state/profile.json", {
    schemaVersion: "1",
    profileVersion: 1,
    mode: "strict",
    applies: { mobile: false, payments: false },
    askFirst: ["Changing schema"],
    rules: [
      rule,
      {
        ...rule,
        id: "team.mobile",
        appliesWhen: "mobile",
        statement: "Mobile only",
      },
      { ...rule, id: "team.old", statement: "Excepted" },
      {
        ...rule,
        id: "stack.db",
        statement: "Prefer database",
        check: { kind: "dependency", anyOf: ["example-db"] },
      },
    ],
    exceptions: [
      {
        ruleId: "team.old",
        reason: "Legacy",
        status: "approved",
        proposedAt: stamp,
        approvedAt: stamp,
        decisionId: null,
      },
    ],
  });
  await put("requirements.txt", "flask==3.0.0");
  const { text } = await run();
  expect(text).toContain("Ask first — Changing schema");
  expect(text).toContain("Review each patch");
  expect(text).not.toMatch(/Mobile only|Excepted/);
  expect(text).toContain("Profile (must) — Prefer database (example-db)");
  expect(text).toContain("Declared dependencies — flask");
});
it("shares only eligible conventions and how-tos", async () => {
  const common = {
    schemaVersion: 1,
    kind: "convention",
    scope: "organization",
    status: "approved",
    title: "Practice",
    body: "Review",
    provenance: { type: "ai", agent: "test", session: "one" },
    approvedBy: "Pat",
    createdAt: stamp,
    updatedAt: stamp,
  };
  for (const [i, extra] of [
    {},
    { kind: "how-to" },
    { status: "proposed" },
    { approvedBy: " " },
    { kind: "learning" },
    { sensitivity: "personal" },
    { extra: "ghp_" + "a".repeat(36) },
    { id: "memory.same" },
    { id: "memory.same" },
  ].entries())
    await put(".priozar/memory/" + i + ".json", {
      ...common,
      id: "memory.item" + i,
      ...extra,
    });
  expect((await run()).text.match(/memory\.\w+/g)).toEqual([
    "memory.item0",
    "memory.item1",
  ]);
});
it("ranks active work before ready work and uses orchestration priority within status", async () => {
  const issue = (name: string, status: string) => ({
    name,
    description: name,
    status,
    id: "issue." + name,
    scope: { include: ["src/**"], exclude: [] },
    createdAt: stamp,
    updatedAt: stamp,
  });
  await put(
    ".priozar/state/work.json",
    envelope({
      ...createInitialWorkState(),
      issues: [
        issue("later", "ready"),
        issue("urgent", "ready"),
        issue("now", "active"),
        issue("done", "completed"),
        issue("gone", "canceled"),
      ],
      activeWork: { kind: "issue", id: "issue.now", startedAt: stamp },
    }),
  );
  await put(
    ".priozar/orchestration/state.json",
    envelope({
      ...createInitialOrchestrationState(),
      nodes: [
        {
          workId: "issue.urgent",
          objective: "Fix",
          acceptanceCriteria: [],
          stage: "implementation",
          role: "general",
          dependencies: [],
          priority: 100,
          releaseCritical: false,
          risk: "normal",
          scope: { include: ["src/**"], exclude: [] },
          requiredCapabilities: [],
          status: "ready",
          blockedReasons: [],
          createdAt: stamp,
          updatedAt: stamp,
        },
      ],
    }),
  );
  expect((await run()).text.match(/issue\.\w+/g)).toEqual([
    "issue.now",
    "issue.urgent",
    "issue.later",
  ]);
});
it("withholds secrets, malformed state and linked sources", async () => {
  const token = "ghp_" + "z".repeat(36);
  await put("README.md", "Example " + token);
  await put(".priozar/state/work.json", "broken" + token);
  await put("private.txt", "## Purpose\nHidden goal");
  await put("other.txt", '{"dependencies":{"hidden-lib":"1"}}');
  await symlink(path.join(root, "private.txt"), path.join(root, "VISION.md"));
  await symlink(path.join(root, "other.txt"), path.join(root, "package.json"));
  const { text, errors } = await run();
  expect(text + errors).not.toMatch(/Hidden goal|ghp_|hidden-lib/);
  expect(text).toContain("Work state unavailable");
});
it("reserves space for each section at the smallest configured budget", async () => {
  await put(".priozar/config.json", {
    ...config,
    contextBudget: { maxTokens: 1000 },
  });
  await put(".priozar/state/profile.json", {
    schemaVersion: "1",
    profileVersion: 1,
    mode: "strict",
    applies: { mobile: false, payments: false },
    askFirst: Array(50).fill("x".repeat(500)),
    rules: [],
    exceptions: [],
  });
  const { text } = await run();
  expect(text.length + 1).toBeLessThanOrEqual(4000);
  expect(text.match(/^## /gm)).toHaveLength(4);
  expect(text).toContain("omitted");
});
it("rejects arguments and invalid project configuration without emitting a brief", async () => {
  expect((await run(["--all"])).code).toBe(EXIT_CODE.usage);
  await put(".priozar/config.json", "invalid");
  expect(await run()).toMatchObject({ code: EXIT_CODE.invalidState, text: "" });
});
