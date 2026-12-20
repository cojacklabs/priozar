import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { runMemoryCommand } from "../src/commands/memory.js";
import { runDoctor } from "../src/commands/doctor.js";
import { initializeProject } from "../src/commands/init.js";
import { EXIT_CODE } from "../src/core/errors.js";
import { memoryItemSchema, type MemoryItem } from "../src/memory/schema.js";
import {
  createMemoryItem,
  transitionMemory,
  loadMemoryItems,
  memoryDirectory,
} from "../src/memory/store.js";

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(
    roots.splice(0).map((dir) => rm(dir, { recursive: true, force: true })),
  );
});

async function project(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "priozar-memory-"));
  roots.push(root);
  await mkdir(path.join(root, ".git"));
  await initializeProject({ projectRoot: root });
  return root;
}

const NOW = "2026-12-20T00:00:00.000Z";

function item(overrides: Record<string, unknown> = {}) {
  return {
    schemaVersion: 1,
    id: "memory.use-short-steps",
    kind: "convention",
    title: "Give tasks in short steps",
    body: "Break work into short increments.",
    scope: "project",
    status: "proposed",
    provenance: { type: "person", name: "Colton" },
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  };
}

describe("memory item schema", () => {
  it("fills the defaults", () => {
    const parsed = memoryItemSchema.parse(item());
    expect(parsed.sensitivity).toBe("normal");
    expect(parsed.references).toEqual([]);
    expect(parsed.editedBy).toEqual([]);
  });

  it("accepts an AI author with an opaque session, and references", () => {
    const parsed = memoryItemSchema.parse(
      item({
        provenance: { type: "ai", agent: "claude", session: "s-123" },
        references: [{ type: "path", value: "src/memory/schema.ts" }],
      }),
    );
    expect(parsed.provenance.type).toBe("ai");
    expect(parsed.references).toHaveLength(1);
  });

  it("keeps unknown fields so a newer Priozar can add one", () => {
    const parsed = memoryItemSchema.parse(item({ futureField: 7 }));
    expect((parsed as Record<string, unknown>).futureField).toBe(7);
  });

  it("needs a reason when rejected and a replacement when superseded", () => {
    expect(
      memoryItemSchema.safeParse(item({ status: "rejected" })).success,
    ).toBe(false);
    expect(
      memoryItemSchema.safeParse(
        item({ status: "rejected", rejectionReason: "Out of date." }),
      ).success,
    ).toBe(true);
    expect(
      memoryItemSchema.safeParse(item({ status: "superseded" })).success,
    ).toBe(false);
    expect(
      memoryItemSchema.safeParse(
        item({ status: "superseded", supersededBy: "memory.new" }),
      ).success,
    ).toBe(true);
  });

  it("refuses an unknown kind, scope or bad id", () => {
    expect(memoryItemSchema.safeParse(item({ kind: "rumor" })).success).toBe(
      false,
    );
    expect(memoryItemSchema.safeParse(item({ scope: "galaxy" })).success).toBe(
      false,
    );
    expect(memoryItemSchema.safeParse(item({ id: "../escape" })).success).toBe(
      false,
    );
  });
});

describe("memory store", () => {
  it("writes an item and reads it back", async () => {
    const root = await project();
    await createMemoryItem(root, item());
    const { items, skipped } = await loadMemoryItems(root);
    expect(items.map((entry) => entry.id)).toEqual(["memory.use-short-steps"]);
    expect(skipped).toEqual([]);
  });

  it("never overwrites an existing item", async () => {
    const root = await project();
    await createMemoryItem(root, item());
    await expect(createMemoryItem(root, item())).rejects.toThrow();
  });

  it("refuses a person-scoped or personal item", async () => {
    const root = await project();
    await expect(
      createMemoryItem(root, item({ scope: "person" })),
    ).rejects.toThrow(/person-scoped/);
    await expect(
      createMemoryItem(root, item({ sensitivity: "personal" })),
    ).rejects.toThrow(/personal item/);
  });

  it("reports such an item found on disk instead of using it", async () => {
    const root = await project();
    await mkdir(memoryDirectory(root), { recursive: true });
    await writeFile(
      path.join(memoryDirectory(root), "memory.p.json"),
      JSON.stringify(item({ id: "memory.p", scope: "person" })),
    );
    const { items, skipped } = await loadMemoryItems(root);
    expect(items).toEqual([]);
    expect(skipped[0]?.reason).toMatch(/person-scoped/);
  });

  it("skips an item from a newer Priozar with a warning, not a failure", async () => {
    const root = await project();
    await createMemoryItem(root, item());
    await writeFile(
      path.join(memoryDirectory(root), "memory.future.json"),
      JSON.stringify(item({ id: "memory.future", schemaVersion: 2 })),
    );
    const { items, skipped } = await loadMemoryItems(root);
    expect(items).toHaveLength(1);
    expect(skipped[0]?.file).toBe("memory.future.json");
    expect(skipped[0]?.reason).toMatch(/newer Priozar/);
  });

  it("skips an unknown kind and a damaged file", async () => {
    const root = await project();
    await mkdir(memoryDirectory(root), { recursive: true });
    await writeFile(
      path.join(memoryDirectory(root), "memory.k.json"),
      JSON.stringify(item({ id: "memory.k", kind: "rumor" })),
    );
    await writeFile(path.join(memoryDirectory(root), "memory.bad.json"), "{no");
    const { items, skipped } = await loadMemoryItems(root);
    expect(items).toEqual([]);
    expect(skipped.map((entry) => entry.file).sort()).toEqual([
      "memory.bad.json",
      "memory.k.json",
    ]);
  });

  it("returns nothing when there is no memory folder", async () => {
    expect(await loadMemoryItems(await project())).toEqual({
      items: [],
      skipped: [],
    });
  });
});

describe("priozar memory", () => {
  const fields = [
    "--kind",
    "learning",
    "--title",
    "Safe Review",
    "--body",
    "Run checks",
  ];
  const proposal = [
    "propose",
    "--agent",
    "codex",
    "--session",
    "s1",
    ...fields,
  ];
  it("captures unique proposals with references, filters status and counts pending items", async () => {
    const root = await project();
    expect(
      (
        await run(root, [
          ...proposal,
          "--ref",
          "path:a:b",
          "--ref",
          "symbol:run",
          "--scope",
          "organization",
        ])
      ).code,
    ).toBe(0);
    expect((await run(root, proposal)).out).toContain("memory.safe-review-2");
    const list = JSON.parse(
      (await run(root, ["list", "--status", "proposed", "--json"])).out,
    );
    expect(list.items).toHaveLength(2);
    expect(
      list.items.find((i: MemoryItem) => i.id === "memory.safe-review"),
    ).toMatchObject({
      scope: "organization",
      references: [
        { type: "path", value: "a:b" },
        { type: "symbol", value: "run" },
      ],
      provenance: { type: "ai", agent: "codex", session: "s1" },
    });
    expect((await run(root, ["list", "--status", "approved"])).out).toBe(
      "No memory items.",
    );
    expect((await run(root, ["list", "--status", "wrong"])).code).toBe(2);
    expect(
      (await runDoctor({ startDirectory: root })).checks.find(
        (c) => c.id === "memory-proposals",
      )?.message,
    ).toMatch(/^2 /);
  });

  it("requires terminal input and output, rejects bypasses and invalid body sources", async () => {
    const root = await project();
    await run(root, proposal);
    for (const args of [
      ["add", ...fields],
      ["approve", "memory.safe-review"],
      ["reject", "memory.safe-review", "--reason", "old"],
    ]) {
      expect((await run(root, [...args, "--yes"])).code).toBe(2);
      const old = Object.getOwnPropertyDescriptor(process.stdin, "isTTY");
      try {
        Object.defineProperty(process.stdin, "isTTY", {
          value: false,
          configurable: true,
        });
        expect((await run(root, args)).err).toContain("terminal");
      } finally {
        if (old) Object.defineProperty(process.stdin, "isTTY", old);
        else Reflect.deleteProperty(process.stdin, "isTTY");
      }
    }
    for (const args of [
      [...proposal, "--stdin"],
      [...proposal, "--skip-scan"],
      ["propose", ...fields],
      ["reject", "memory.safe-review"],
    ]) {
      expect((await run(root, args)).code).toBe(2);
    }
    expect((await loadMemoryItems(root)).items.map((i) => i.status)).toEqual([
      "proposed",
    ]);
  });

  it("blocks secrets in every input before persistence and redacts diagnostics", async () => {
    const root = await project();
    const secret = "sk-" + "x".repeat(30);
    for (const flag of ["--title", "--body", "--session", "--agent", "--ref"]) {
      const args = [...proposal];
      if (flag === "--ref") args.push(flag, "path:" + secret);
      else args[args.indexOf(flag) + 1] = secret;
      const result = await run(root, args);
      expect(result.err).toContain("openai-key");
      expect(JSON.stringify(result)).not.toContain(secret);
    }
    expect((await loadMemoryItems(root)).items).toEqual([]);
  });

  it("preserves proposal attribution and refuses a stale review or secret reason", async () => {
    const root = await project();
    const before = await createMemoryItem(root, item());
    const approved = {
      ...before,
      status: "approved" as const,
      approvedBy: "Colt",
    };
    await expect(
      transitionMemory(root, before, {
        ...before,
        status: "rejected",
        rejectionReason: "sk-" + "a".repeat(25),
      }),
    ).rejects.toThrow(/rejectionReason/);
    await transitionMemory(root, before, approved);
    await expect(transitionMemory(root, before, approved)).rejects.toThrow(
      /changed/,
    );
    expect((await loadMemoryItems(root)).items).toEqual([approved]);
  });

  it("keeps the old item on replacement collision and links a new replacement", async () => {
    const root = await project();
    const before = await createMemoryItem(root, item({ status: "approved" }));
    const fresh = { ...before, id: "memory.next" };
    const after = {
      ...before,
      status: "superseded" as const,
      supersededBy: fresh.id,
    };
    await expect(
      transitionMemory(
        root,
        before,
        { ...after, supersededBy: before.id },
        before,
      ),
    ).rejects.toThrow();
    expect((await loadMemoryItems(root)).items).toEqual([before]);
    await transitionMemory(root, before, after, fresh);
    expect((await loadMemoryItems(root)).items).toEqual(
      expect.arrayContaining([after, fresh]),
    );
  });
  async function run(root: string, args: string[]) {
    const out: string[] = [];
    const err: string[] = [];
    const code = await runMemoryCommand({
      args,
      startDirectory: root,
      output: {
        stdout: (line: string) => out.push(line),
        stderr: (line: string) => err.push(line),
      },
    });
    return { code, out: out.join("\n"), err: err.join("\n") };
  }

  it("lists, shows and prints JSON", async () => {
    const root = await project();
    await createMemoryItem(root, item());
    const list = await run(root, ["list"]);
    expect(list.out).toContain("memory.use-short-steps  proposed  convention");
    const show = await run(root, ["show", "memory.use-short-steps"]);
    expect(JSON.parse(show.out).title).toBe("Give tasks in short steps");
    const json = JSON.parse((await run(root, ["list", "--json"])).out);
    expect(json.items).toHaveLength(1);
  });

  it("says so when there are no items, and when an id is unknown", async () => {
    const root = await project();
    expect((await run(root, ["list"])).out).toBe("No memory items.");
    expect((await run(root, ["show", "memory.none"])).code).toBe(
      EXIT_CODE.notFound,
    );
  });

  it("refuses unknown usage", async () => {
    const root = await project();
    expect((await run(root, [])).code).toBe(EXIT_CODE.usage);
    expect((await run(root, ["add"])).code).toBe(EXIT_CODE.usage);
    expect((await run(root, ["show"])).code).toBe(EXIT_CODE.usage);
  });

  it("doctor warns about a skipped item and stays healthy", async () => {
    const root = await project();
    await mkdir(memoryDirectory(root), { recursive: true });
    await writeFile(path.join(memoryDirectory(root), "memory.bad.json"), "{no");
    const report = await runDoctor({ startDirectory: root });
    expect(report.checks.find((c) => c.id === "memory-items")?.status).toBe(
      "warning",
    );
    expect(report.healthy).toBe(true);
  });
});
