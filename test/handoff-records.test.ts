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

import { runCheckCommand } from "../src/commands/check.js";
import { runHandoffCommand } from "../src/commands/handoff.js";
import { createDefaultConfig } from "../src/core/config.js";
import { EXIT_CODE } from "../src/core/errors.js";
import { heldBecause } from "../src/records/stop.js";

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

  it("blocks Claude edits in a copy that is behind until it is updated", async () => {
    const remote = await mkdtemp(path.join(tmpdir(), "priozar-remote-"));
    const local = await mkdtemp(path.join(tmpdir(), "priozar-local-"));
    const cloud = root;
    const edit = async () => {
      const err: string[] = [];
      await runCheckCommand({
        args: ["--hook", "claude"],
        startDirectory: local,
        output: { stdout: () => {}, stderr: (s) => err.push(s) },
        readStdin: async () =>
          JSON.stringify({
            cwd: local,
            hook_event_name: "PreToolUse",
            tool_name: "Edit",
            tool_input: { file_path: "one" },
          }),
      });
      return err.join("\n");
    };
    try {
      execFileSync("git", ["init", "-q", "--bare", remote]);
      git("remote", "add", "origin", remote);
      git("push", "-q", "origin", "work");
      execFileSync("git", ["clone", "-q", "-b", "work", remote, local]);

      // The cloud session changes code, pushes it and saves its record.
      await commit("two");
      git("push", "-q", "origin", "work");
      await save("s-1", { objective: "Ship totals." });
      await commit("record");
      git("push", "-q", "origin", "work");

      // The local copy is behind and has an uncommitted edit.
      root = local;
      git("config", "user.name", "Ada");
      git("config", "user.email", "ada@example.test");
      git("config", "commit.gpgsign", "false");
      await writeFile(path.join(local, "one"), "half finished");
      git("fetch", "-q");

      const picked = await run("pickup");
      expect(picked.code).toBe(EXIT_CODE.invalidState);
      expect(picked.text).toContain("behind");
      expect(picked.text).toContain("uncommitted");
      expect(await edit()).toContain("This copy is behind");
      expect(git("status", "--porcelain")).toBe("M one");

      // Updating releases the hold, and the record says what comes next.
      git("checkout", "-q", "--", "one");
      git("merge", "-q", "--ff-only", "origin/work");
      expect(await edit()).not.toContain("pickup");
      const again = await run("pickup");
      expect(again.text).toContain("Ship totals.");
      expect(again.text).toContain("Wire the payment form.");
    } finally {
      root = cloud;
      await rm(remote, { recursive: true, force: true });
      await rm(local, { recursive: true, force: true });
    }
  });

  it("lets the person's go-ahead release a hold", async () => {
    await save("s-1");
    await writeFile(path.join(root, "one"), "edited");
    expect((await run("pickup")).code).toBe(EXIT_CODE.invalidState);
    expect(await heldBecause(root)).toContain("--proceed");
    const told = await run("pickup", "record.s-1", "--proceed");
    expect(told.code).toBe(EXIT_CODE.success);
    expect(await heldBecause(root)).toBeUndefined();
  });

  it("lets Claude write a draft without a task, and only a draft", async () => {
    const edit = (file: string) =>
      runCheckCommand({
        args: ["--hook", "claude"],
        startDirectory: root,
        output: { stdout: () => {}, stderr: () => {} },
        readStdin: async () =>
          JSON.stringify({
            cwd: root,
            hook_event_name: "PreToolUse",
            tool_name: "Write",
            tool_input: { file_path: file },
          }),
      });
    expect(await edit(".priozar/drafts/handoff.json")).toBe(EXIT_CODE.success);
    for (const file of [
      ".priozar/drafts/../config.json",
      ".priozar/drafts/handoff.sh",
      ".priozar/records/record.s-1.json",
      "one",
    ]) {
      expect(await edit(file)).not.toBe(EXIT_CODE.success);
    }

    await mkdir(path.join(root, ".priozar", "drafts"));
    const draft = path.join(root, ".priozar", "drafts", "handoff.json");
    await writeFile(draft, JSON.stringify({ objective: "o", nextStep: "n" }));
    const saved = await run(
      "save",
      "--agent",
      "claude",
      "--session",
      "s-1",
      "--file",
      draft,
    );
    expect(saved.code).toBe(EXIT_CODE.success);
    await expect(readFile(draft)).rejects.toThrow();
  });
});
