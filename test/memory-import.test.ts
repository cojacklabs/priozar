import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runMemoryCommand } from "../src/commands/memory.js";
import { initializeProject } from "../src/commands/init.js";
import { eligibleMemory } from "../src/memory/handoff.js";
import { loadMemoryItems, transitionMemory } from "../src/memory/store.js";

let root: string;
beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), "priozar-import-"));
  await mkdir(path.join(root, ".git"));
  await initializeProject({ projectRoot: root });
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});
async function run(data: unknown, args: string[] = [], name = "notes.json") {
  const file = path.join(root, name);
  const bytes =
    typeof data === "string" || Buffer.isBuffer(data)
      ? data
      : JSON.stringify(data);
  await writeFile(file, bytes);
  const out: string[] = [],
    err: string[] = [];
  const code = await runMemoryCommand({
    args: ["import", file, ...args],
    startDirectory: root,
    output: { stdout: (m) => out.push(m), stderr: (m) => err.push(m) },
  });
  expect(await readFile(file)).toEqual(Buffer.from(bytes));
  return { code, out: out.join("\n"), err: err.join("\n") };
}
const note = { title: "Tests", body: "Run checks before release." };
describe("manual memory import", () => {
  it.each(["notes.md", "notes.txt", "notes.markdown"])(
    "previews %s without writing",
    async (name) => {
      const data = "# Tests\nRun checks.";
      const preview = await run(data, [], name);
      expect(preview.code).toBe(0);
      const { proposals } = JSON.parse(preview.out);
      expect(proposals[0]).toMatchObject({
        title: name.endsWith("txt") ? "# Tests" : "Tests",
        body: data,
        status: "proposed",
        provenance: {
          type: "import",
          record: 1,
          sourceSha256: expect.stringMatching(/^[a-f0-9]{64}$/),
        },
      });
      expect((await loadMemoryItems(root)).items).toHaveLength(0);
      expect((await run(data, ["--apply"], name)).out).toContain(
        proposals[0].id,
      );
    },
  );
  it("strips imported trust, deduplicates and preserves subsequent reviews", async () => {
    const source = {
      ...note,
      status: "approved",
      approvedBy: "A",
      id: "memory.previous",
      createdAt: "old",
      provenance: { type: "person", name: "A" },
    };
    expect(
      (
        await run({ items: [source, note, { ...note, title: "Other" }] }, [
          "--apply",
        ])
      ).out,
    ).toContain("Proposed: 2. Duplicates skipped: 1");
    const items = (await loadMemoryItems(root)).items;
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item.id).toMatch(/^memory\.import-/);
      expect(item.createdAt).not.toBe("old");
      expect(item.approvedBy).toBeUndefined();
      expect(eligibleMemory(item)).toBe(false);
      expect(eligibleMemory({ ...item, status: "approved" })).toBe(false);
      await transitionMemory(
        root,
        item,
        item.title === "Other"
          ? {
              ...item,
              status: "rejected",
              rejectedBy: "Tester",
              rejectionReason: "Duplicate",
            }
          : { ...item, status: "approved", approvedBy: "Tester" },
      );
    }
    expect(
      (await run([note, { ...note, title: "Other" }], ["--apply"])).out,
    ).toContain("Proposed: 0. Duplicates skipped: 2");
    expect(
      (await loadMemoryItems(root)).items.filter(eligibleMemory),
    ).toHaveLength(1);
  });
  it("refuses a late secret without echoing it or writing earlier notes", async () => {
    const secret = "ghp_" + "a".repeat(36);
    const result = await run([note, { ...note, body: secret }], ["--apply"]);
    expect(result.err).toContain("Secret");
    expect(result.err + result.out).not.toContain(secret);
    expect((await loadMemoryItems(root)).items).toHaveLength(0);
  });
  it("rejects private, malformed and oversized inputs and unsupported flags", async () => {
    for (const data of [
      [note, { ...note, scope: "person" }],
      { ...note, sensitivity: "personal" },
      { sensitivity: "personal", items: [note] },
      [{ ...note, messages: [] }],
      [],
      Array(101).fill(note),
      "{",
      Buffer.from([255]),
      { ...note, schemaVersion: 2 },
      { ...note, body: "x".repeat(20001) },
    ]) {
      expect((await run(data, ["--apply"])).code).not.toBe(0);
    }
    expect((await run(note, ["--approve"])).code).not.toBe(0);
    expect((await run("sample", ["--apply"], "file.zip")).code).not.toBe(0);
    expect((await loadMemoryItems(root)).items).toHaveLength(0);
  });
  it("requires explicit assistant selection and excludes surrounding conversation", async () => {
    const data = {
      messages: [
        { role: "user", content: "Excluded" },
        { role: "assistant", content: "Selected" },
      ],
    };
    for (const args of [[], ["--message", "1"], ["--message", "3"]])
      expect((await run(data, [...args, "--apply"])).code).not.toBe(0);
    expect((await run(data, ["--message", "2", "--apply"])).code).toBe(0);
    const { items } = await loadMemoryItems(root);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      body: "Selected",
      provenance: { format: "assistant", record: 2 },
    });
    expect(JSON.stringify(items)).not.toContain("Excluded");
  });
  it("reads mapped text and chat message blocks", async () => {
    for (const [data, selector] of [
      [
        {
          mapping: {
            key: {
              message: {
                author: { role: "assistant" },
                content: { content_type: "text", parts: ["Selected"] },
              },
            },
          },
        },
        "key",
      ],
      [
        {
          chat_messages: [
            {
              sender: "assistant",
              content: [{ type: "text", text: "Selected" }],
            },
          ],
        },
        "1",
      ],
    ] as const) {
      expect((await run(data, ["--message", selector])).out).toContain(
        "Selected",
      );
    }
  });
});
