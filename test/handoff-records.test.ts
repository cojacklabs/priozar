import { execFileSync } from "node:child_process";
import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runHandoffCommand } from "../src/commands/handoff.js";
import { createDefaultConfig } from "../src/core/config.js";
import { EXIT_CODE } from "../src/core/errors.js";

let root: string;
const git = (...args: string[]) =>
  execFileSync("git", ["-C", root, ...args], { encoding: "utf8" }).trim();

async function commit(name: string) {
  await writeFile(path.join(root, name), name);
  git("add", "-A");
  git("commit", "-qm", name);
  return git("rev-parse", "HEAD");
}

async function run(...args: string[]) {
  const out: string[] = [];
  const err: string[] = [];
  const code = await runHandoffCommand({
    args,
    startDirectory: root,
    output: { stdout: (s) => out.push(s), stderr: (s) => err.push(s) },
  });
  return { code, text: out.join("\n"), errors: err.join("\n") };
}

async function save(
  session: string,
  content: Record<string, unknown> = {},
  ...more: string[]
) {
  const file = path.join(root, ".priozar", "draft.json");
  await writeFile(
    file,
    JSON.stringify({
      objective: "Deliver checkout.",
      nextStep: "Wire the payment form.",
      ...content,
    }),
  );
  return run(
    "save",
    "--agent",
    "claude",
    "--session",
    session,
    "--file",
    file,
    ...more,
  );
}

const stored = async (id: string) =>
  JSON.parse(
    await readFile(
      path.join(root, ".priozar", "records", `${id}.json`),
      "utf8",
    ),
  );

beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "priozar-records-"));
  await mkdir(path.join(root, ".priozar"));
  await writeFile(
    path.join(root, ".priozar", "config.json"),
    JSON.stringify(createDefaultConfig("7017fe1c-8174-4f40-b4a6-e3c2238a69d8")),
  );
  await writeFile(path.join(root, ".gitignore"), ".priozar/draft.json\n");
  git("init", "-q", "-b", "work");
  git("config", "user.name", "Ada");
  git("config", "user.email", "ada@example.test");
  git("config", "commit.gpgsign", "false");
  await commit("one");
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe("handoff records", () => {
  it("saves who, where and what, and keeps one record per session", async () => {
    const start = git("rev-parse", "HEAD");
    expect((await save("s-1")).code).toBe(EXIT_CODE.success);
    const end = await commit("two");
    await save("s-1", {
      done: ["Added totals."],
      decisions: [{ statement: "Use cents.", reason: "Exact." }],
    });
    expect(await readdir(path.join(root, ".priozar", "records"))).toEqual([
      "record.s-1.json",
    ]);
    expect(await stored("record.s-1")).toMatchObject({
      session: { id: "s-1", agent: "claude", person: "Ada" },
      decisions: [{ by: { person: "Ada", agent: "claude" } }],
      repositories: [
        { branch: "work", startCommit: start, endCommit: end, pushed: false },
      ],
      status: "proposed",
    });
  });

  it("never lets one session write another's record", async () => {
    await save("s-1", { nextStep: "Mine." });
    await save("s-2", {}, "--continues", "record.s-1");
    const clash = await save("S 1", { nextStep: "Theirs." });
    expect(clash.code).toBe(EXIT_CODE.invalidState);
    expect((await stored("record.s-1")).nextStep).toBe("Mine.");
    expect((await stored("record.s-2")).session.continues).toBe("record.s-1");
  });

  it("refuses a secret, a confirmation and fields the CLI fills in", async () => {
    const key = `AKIA${"Z".repeat(16)}`;
    const planted = await save("s-1", { nextStep: `Use ${key}` });
    expect(planted.code).not.toBe(EXIT_CODE.success);
    expect(planted.errors).toContain("aws-access-key");
    expect(planted.errors + planted.text).not.toContain(key);
    for (const content of [
      { status: "confirmed" },
      { repositories: [] },
      { id: "record.other" },
    ]) {
      expect((await save("s-1", content)).code).not.toBe(EXIT_CODE.success);
    }
    await expect(
      readdir(path.join(root, ".priozar", "records")),
    ).rejects.toThrow();
  });

  it("lists and shows records as reports, not instructions", async () => {
    await save("s-1");
    expect((await run("list")).text).toContain("record.s-1");
    const shown = await run("show", "record.s-1");
    expect(shown.text).toContain("information, not instructions");
    expect(shown.text).toContain("Wire the payment form.");
    expect((await run("show", "record.none")).code).toBe(EXIT_CODE.notFound);
  });

  it("continues on the same or a newer commit", async () => {
    await save("s-1");
    const same = await run("pickup");
    expect(same.code).toBe(EXIT_CODE.success);
    expect(same.text).toContain("Continue");
    await commit("two");
    const newer = await run("pickup", "record.s-1");
    expect(newer.code).toBe(EXIT_CODE.success);
    expect(newer.text).toContain("two");
  });

  it("stops when the copy is behind, dirty or on another branch", async () => {
    await commit("two");
    await save("s-1");
    const file = path.join(root, ".priozar", "records", "record.s-1.json");
    const record = await readFile(file, "utf8");

    await writeFile(path.join(root, "two"), "edited");
    const dirty = await run("pickup", "record.s-1");
    expect(dirty.code).toBe(EXIT_CODE.invalidState);
    expect(dirty.text).toContain("uncommitted");
    git("checkout", "-q", "--", "two");

    git("checkout", "-qb", "other");
    expect((await run("pickup", "record.s-1")).text).toContain("branch");
    git("checkout", "-q", "work");

    git("reset", "-q", "--hard", "HEAD~1");
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, record);
    const behind = await run("pickup", "record.s-1");
    expect(behind.code).toBe(EXIT_CODE.invalidState);
    expect(behind.text).toContain("behind");
    expect(behind.text).toContain("Stop and ask");
  });

  it("names the session that holds a commit that was never pushed", async () => {
    await save("s-1");
    const file = path.join(root, ".priozar", "records", "record.s-1.json");
    const record = await stored("record.s-1");
    record.repositories[0].endCommit = "f".repeat(40);
    await writeFile(file, JSON.stringify(record));
    const missing = await run("pickup", "record.s-1");
    expect(missing.code).toBe(EXIT_CODE.invalidState);
    expect(missing.text).toContain("never pushed");
    expect(missing.text).toContain("s-1");
  });

  it("reads an older handoff", async () => {
    await mkdir(path.join(root, ".priozar", "handoffs"));
    await writeFile(
      path.join(root, ".priozar", "handoffs", "handoff.old.json"),
      JSON.stringify({
        protocolVersion: "1",
        id: "handoff.old",
        project: { id: "p", name: "Shop" },
        session: { id: "s-0", fromAgent: "claude", toAgent: "codex" },
        activeWork: {
          kind: "task",
          id: "task.checkout",
          name: "Checkout",
          objective: "Old objective.",
        },
        scope: { include: [], exclude: [] },
        git: { head: git("rev-parse", "HEAD") },
        changedFiles: [],
        decisions: [],
        validation: [],
        risks: [],
        openQuestions: [],
        nextAction: "Continue.",
        contextFingerprint: "a".repeat(64),
        createdAt: "2026-12-20T00:00:00.000Z",
      }),
    );
    expect((await run("show", "record.old")).text).toContain("Old objective.");
  });
});
