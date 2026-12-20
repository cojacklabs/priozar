import { mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import { z } from "zod";
import { main } from "../../src/cli/index.js";
import { initializeProject } from "../../src/commands/init.js";
import { createProjectTools } from "../../src/mcp/tools.js";
import {
  loadMemoryItems,
  memoryDirectory,
  createMemoryItem,
} from "../../src/memory/store.js";

let root: string;
const proposal = {
  kind: "learning",
  title: "Session lesson",
  body: "--project /elsewhere",
  agent: "codex",
  session: "opaque",
  references: [{ type: "symbol", value: "x:y" }],
};
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "priozar-memory-mcp-"));
  await initializeProject({ projectRoot: root });
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});
async function call(
  name: string,
  input: Record<string, unknown> = {},
  directory = root,
) {
  const tool = createProjectTools(directory, main).find(
    (t) => t.name === name,
  )!;
  return JSON.parse(
    await tool.run(z.strictObject(tool.inputShape).parse(input)),
  );
}

it("preserves AI provenance and never treats an unreviewed title or body as instructions", async () => {
  const receipt = await call("propose_memory", proposal);
  expect(receipt).toEqual({
    id: "memory.session-lesson",
    status: "proposed",
    trust: "UNTRUSTED_DATA",
  });
  expect((await call("list_memory")).items).toEqual([]);
  const list = await call("list_memory", { status: "proposed" });
  expect(list.items[0]).toMatchObject(receipt);
  expect(list.items[0]).not.toHaveProperty("body");
  expect(await call("get_memory", { id: receipt.id })).toMatchObject({
    ...receipt,
    body: proposal.body,
    references: proposal.references,
    provenance: { type: "ai", agent: "codex", session: "opaque" },
  });
});

it("paginates approved records and marks historical items untrusted", async () => {
  await call("propose_memory", proposal);
  const [original] = (await loadMemoryItems(root)).items;
  for (const status of ["approved", "approved2", "rejected", "superseded"]) {
    await createMemoryItem(root, {
      ...original,
      id: "memory." + status,
      status: status === "approved2" ? "approved" : status,
      approvedBy: status.startsWith("approved") ? "Reviewer" : undefined,
      rejectionReason: status === "rejected" ? "old" : undefined,
      supersededBy: status === "superseded" ? "memory.approved" : undefined,
    });
  }
  const first = await call("list_memory", { limit: 1 });
  expect(first.nextOffset).toBe(1);
  expect(first.items[0].trust).toBe("APPROVED_DATA");
  expect((await call("list_memory", { offset: 1 })).items[0].id).toBe(
    "memory.approved2",
  );
  expect((await call("list_memory", { kind: "gotcha" })).items).toEqual([]);
  for (const status of ["rejected", "superseded"]) {
    expect((await call("get_memory", { id: "memory." + status })).trust).toBe(
      "UNTRUSTED_DATA",
    );
  }
});

it("rejects attempts to pass authority, file paths or unsupported switches", async () => {
  for (const key of [
    "status",
    "author",
    "bodyFile",
    "project",
    "supersedes",
    "approve",
    "stdin",
  ]) {
    await expect(
      call("propose_memory", { ...proposal, [key]: "approved" }),
    ).rejects.toThrow();
  }
  await expect(
    call("propose_memory", { ...proposal, scope: "person" }),
  ).rejects.toThrow();
  await expect(call("get_memory", { id: "../outside" })).rejects.toThrow();
  await expect(call("list_memory", { limit: 1000 })).rejects.toThrow();
  expect((await loadMemoryItems(root)).items).toEqual([]);
});

it("redacts secret refusals, withholds unsafe files and excludes parser details", async () => {
  const secret = "sk-" + "Z".repeat(24);
  await expect(
    call("propose_memory", { ...proposal, body: secret }),
  ).rejects.toThrow(
    /^Secret detected in body \(openai-key\)\. Reword the item\.$/,
  );
  expect((await loadMemoryItems(root)).items).toEqual([]);
  const receipt = await call("propose_memory", proposal);
  const [raw] = (await loadMemoryItems(root)).items;
  const dir = memoryDirectory(root);
  await writeFile(
    path.join(dir, receipt.id + ".json"),
    JSON.stringify({ ...raw, body: secret }),
  );
  await writeFile(path.join(dir, "bad.json"), secret);
  expect(await call("list_memory", { status: "proposed" })).toEqual({
    items: [],
    skipped: 2,
    nextOffset: null,
  });
  await expect(call("get_memory", { id: receipt.id })).rejects.toThrow(
    /withheld/,
  );
});

it.skipIf(process.platform === "win32")(
  "does not read a memory file linked outside the store",
  async () => {
    const { id } = await call("propose_memory", proposal);
    const file = path.join(memoryDirectory(root), id + ".json");
    const [raw] = (await loadMemoryItems(root)).items;
    await writeFile(path.join(root, "elsewhere"), JSON.stringify(raw));
    await rm(file);
    await symlink(path.join(root, "elsewhere"), file);
    await expect(call("get_memory", { id })).rejects.toThrow(/unavailable/);
  },
);

it("keeps AI items without reviewer attribution out of trusted context", async () => {
  await call("propose_memory", proposal);
  const [original] = (await loadMemoryItems(root)).items;
  for (const [name, reviewer] of [
    ["missing", undefined],
    ["blank", "   "],
  ]) {
    const id = "memory." + name;
    await createMemoryItem(root, {
      ...original,
      id,
      status: "approved",
      approvedBy: reviewer,
    });
    expect((await call("get_memory", { id })).trust).toBe("UNTRUSTED_DATA");
  }
  await createMemoryItem(root, {
    ...original,
    id: "memory.person",
    status: "approved",
    provenance: { type: "person", name: "Reviewer" },
  });
  const result = await call("list_memory");
  expect(result.items.map((item: { id: string }) => item.id)).toEqual([
    "memory.person",
  ]);
  expect(result.skipped).toBe(2);
});

it("does not share proposals between attached projects", async () => {
  const other = await mkdtemp(path.join(tmpdir(), "priozar-other-"));
  try {
    await initializeProject({ projectRoot: other });
    const { id } = await call("propose_memory", proposal);
    expect(
      (await call("list_memory", { status: "proposed" }, other)).items,
    ).toEqual([]);
    await expect(call("get_memory", { id }, other)).rejects.toThrow(
      /unavailable/,
    );
  } finally {
    await rm(other, { recursive: true, force: true });
  }
});
