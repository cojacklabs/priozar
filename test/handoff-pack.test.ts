import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  mkdtemp,
  mkdir,
  writeFile,
  rm,
  readdir,
  readFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { createDefaultConfig } from "../src/core/config.js";
import { runHandoffCommand } from "../src/commands/handoff.js";
import { EXIT_CODE } from "../src/core/errors.js";
import { CharacterTokenEstimator } from "../src/context/estimator.js";

let root: string, dir: string;
const stamp = "2026-12-21T05:00:00Z";
async function roles(role: unknown) {
  await writeFile(
    path.join(dir, "handoff-roles.json"),
    JSON.stringify({ schemaVersion: 1, roles: { "team-x": role } }),
  );
}
async function add(name: string, extra: Record<string, unknown> = {}) {
  await writeFile(
    path.join(dir, "memory", name + ".json"),
    JSON.stringify({
      schemaVersion: 1,
      id: "memory." + name,
      kind: "learning",
      title: name,
      body: "Use " + name,
      scope: "project",
      status: "approved",
      provenance: { type: "person", name: "Reviewer" },
      createdAt: stamp,
      updatedAt: stamp,
      ...extra,
    }),
  );
}
const args = ["pack", "--role", "team-x"];
async function run(input = args) {
  const out: string[] = [],
    err: string[] = [];
  const code = await runHandoffCommand({
    args: input,
    startDirectory: root,
    output: { stdout: (s) => out.push(s), stderr: (s) => err.push(s) },
  });
  return { code, text: out.join("\n"), errors: err.join("\n") };
}
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "priozar-pack-"));
  dir = path.join(root, ".priozar");
  await mkdir(path.join(dir, "memory"), { recursive: true });
  const config = createDefaultConfig("7017fe1c-8174-4f40-b4a6-e3c2238a69d8");
  config.contextBudget.maxTokens = 1000;
  await writeFile(path.join(dir, "config.json"), JSON.stringify(config));
  await roles({ kinds: ["learning"] });
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("handoff pack", () => {
  it("runs the built CLI, respects role order and keeps the repository unchanged", async () => {
    await roles({ ids: ["memory.z"], kinds: ["gotcha", "learning"] });
    await add("a");
    await add("z", {
      body: "one\ntwo",
      references: [{ type: "path", value: "README.md" }],
    });
    await add("b", { kind: "gotcha" });
    await add("hidden", { kind: "how-to" });
    const snapshot = async () =>
      Promise.all(
        (await readdir(dir, { recursive: true }))
          .sort()
          .filter((f) => f.endsWith(".json"))
          .map((f) => readFile(path.join(dir, f), "utf8")),
      );
    const before = await snapshot();
    const result = spawnSync(
      process.execPath,
      [path.resolve("dist/cli.js"), "handoff", ...args],
      { cwd: root, encoding: "utf8" },
    );
    expect(result.status, result.stderr).toBe(0);
    expect(result.stdout).toBe((await run()).text + "\n");
    expect(result.stdout.match(/memory\.\w+/g)).toEqual([
      "memory.z",
      "memory.b",
      "memory.a",
    ]);
    expect(result.stdout).toContain("README.md");
    expect(await snapshot()).toEqual(before);
  });
  it("withholds unapproved, ambiguous, sensitive, secret-bearing and unsupported items", async () => {
    const ai = { type: "ai", agent: "test", session: "abc" };
    await add("ok", { provenance: ai, approvedBy: "Reviewer" });
    for (const [i, fields] of [
      { status: "proposed" },
      { status: "rejected", rejectionReason: "declined" },
      { status: "superseded", supersededBy: "memory.ok" },
      { provenance: ai, approvedBy: " " },
      { scope: "person" },
      { sensitivity: "personal" },
      { schemaVersion: 2 },
      { extra: "ghp_" + "x".repeat(36) },
      { body: "sk-" + "A".repeat(25) },
      { id: "memory.dupe" },
      { id: "memory.dupe" },
    ].entries())
      await add("hidden" + i, fields);
    const r = await run();
    expect(r.text).toContain("memory.ok");
    expect(r.text + r.errors).not.toMatch(/hidden|dupe|ghp_|AAAAA/);
  });
  it("counts the whole output, skips oversized items and caps overrides at the project budget", async () => {
    await add("a", { body: "x".repeat(4900) });
    await add("b", { body: "🌍".repeat(15) });
    const result = await run([...args, "--max-tokens", "99999"]);
    expect(result.text).toContain("memory.b");
    expect(result.text).not.toContain("memory.a");
    expect(result.errors).toContain("budget");
    const exact = new CharacterTokenEstimator().estimate(result.text + "\n");
    expect((await run([...args, "--max-tokens", String(exact)])).text).toBe(
      result.text,
    );
    expect(
      (await run([...args, "--max-tokens", String(exact - 1)])).text,
    ).toContain("No eligible");
  });
  it("fails closed for invalid settings and unknown roles", async () => {
    expect((await run()).text).toContain("No eligible");
    expect((await run(["pack", "--role", "mobile"])).code).toBe(
      EXIT_CODE.notFound,
    );
    await roles({ kinds: ["unknown"] });
    expect((await run()).code).toBe(EXIT_CODE.invalidState);
    await rm(path.join(dir, "handoff-roles.json"));
    expect((await run()).code).toBe(EXIT_CODE.invalidState);
  });
  it.each([
    ["pack"],
    ["pack", "--role", "../other"],
    [...args, "--role", "other"],
    [...args, "--max-tokens", "0"],
    [...args, "--max-tokens", "1"],
    [...args, "--max-tokens", "12a"],
    [...args, "--all"],
  ])("rejects invalid arguments %s", async (...input) => {
    const r = await run(input);
    expect(r.code).toBe(EXIT_CODE.usage);
    expect(r.text).toBe("");
  });
});
