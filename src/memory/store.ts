import {
  mkdir,
  readdir,
  readFile,
  writeFile,
  rename,
  rm,
  lstat,
  open,
} from "node:fs/promises";
import { isDeepStrictEqual } from "node:util";
import { secretRules } from "../quality/secrets.js";
import { resolveContainedProjectPath } from "../core/paths.js";
import path from "node:path";

import { resolveStateDirectoryPath } from "../core/state-directory.js";
import {
  MEMORY_SCHEMA_VERSION,
  memoryItemSchema,
  type MemoryItem,
} from "./schema.js";

export interface SkippedMemoryItem {
  file: string;
  reason: string;
}

export interface MemoryLoadResult {
  items: MemoryItem[];
  /** Files this Priozar cannot use. They are reported, never fatal. */
  skipped: SkippedMemoryItem[];
}

export function memoryDirectory(projectRoot: string): string {
  return path.join(resolveStateDirectoryPath(projectRoot), "memory");
}

/** What the repository store will not hold. Returns the reason, or undefined. */
export function repositoryStoreRefusal(item: MemoryItem): string | undefined {
  if (item.scope === "person") {
    return "A person-scoped item is not stored in a repository.";
  }
  if (item.sensitivity === "personal") {
    return "A personal item is not stored in a repository.";
  }
  return undefined;
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : "Unreadable file.";
}

/**
 * Reads every item file. A file written by a newer Priozar, with a newer
 * schemaVersion or a kind this version does not know, is skipped with a reason,
 * so an older install keeps working.
 */
export async function loadMemoryItems(
  projectRoot: string,
): Promise<MemoryLoadResult> {
  const directory = memoryDirectory(projectRoot);
  let names: string[];
  try {
    await resolveContainedProjectPath(projectRoot, directory);
    names = (await readdir(directory)).filter((name) => name.endsWith(".json"));
  } catch {
    return { items: [], skipped: [] };
  }
  const items: MemoryItem[] = [];
  const skipped: SkippedMemoryItem[] = [];
  for (const name of names.sort()) {
    let raw: unknown;
    try {
      if (!(await lstat(path.join(directory, name))).isFile()) {
        skipped.push({ file: name, reason: "Not a regular memory file." });
        continue;
      }
      raw = JSON.parse(await readFile(path.join(directory, name), "utf8"));
    } catch (error) {
      skipped.push({
        file: name,
        reason: `Not valid JSON: ${describe(error)}`,
      });
      continue;
    }
    const version = (raw as { schemaVersion?: unknown } | null)?.schemaVersion;
    if (typeof version === "number" && version > MEMORY_SCHEMA_VERSION) {
      skipped.push({
        file: name,
        reason: `Written by a newer Priozar (item schema ${version}, this one reads ${MEMORY_SCHEMA_VERSION}). Update Priozar to read it.`,
      });
      continue;
    }
    const parsed = memoryItemSchema.safeParse(raw);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      skipped.push({
        file: name,
        reason: `Invalid item: ${issue?.path.join(".") || "item"}: ${issue?.message ?? "invalid"}`,
      });
      continue;
    }
    const refusal = repositoryStoreRefusal(parsed.data);
    if (refusal) {
      skipped.push({ file: name, reason: refusal });
      continue;
    }
    items.push(parsed.data);
  }
  return { items, skipped };
}

/** Writes a new item file. It never overwrites, and it applies the store's refusals. */
export async function createMemoryItem(
  projectRoot: string,
  input: unknown,
): Promise<MemoryItem> {
  const item = checkedMemoryItem(input);
  const directory = memoryDirectory(projectRoot);
  await resolveContainedProjectPath(projectRoot, directory);
  await mkdir(directory, { recursive: true });
  await writeFile(path.join(directory, `${item.id}.json`), serialize(item), {
    flag: "wx",
  });
  return item;
}

function serialize(item: MemoryItem) {
  return JSON.stringify(item, null, 2) + "\n";
}

export class MemoryRefusal extends Error {}

export function checkedMemoryItem(input: unknown): MemoryItem {
  const parsed = memoryItemSchema.safeParse(input);
  if (!parsed.success)
    throw new MemoryRefusal(
      "Invalid memory field: " +
        String(parsed.error.issues[0]?.path[0] ?? "item"),
    );
  const item = parsed.data;
  const refusal = repositoryStoreRefusal(item);
  if (refusal) throw new MemoryRefusal(refusal);
  for (const [field, value] of Object.entries(item)) {
    const rule = scanMemoryValue(value) ?? secretRules(field)[0];
    if (rule)
      throw new MemoryRefusal(
        `Secret detected in ${Object.hasOwn(memoryItemSchema.shape, field) ? field : "extension"} (${rule}). Reword the item.`,
      );
  }
  return item;
}

// Inspect decoded strings, including references, provenance and future fields.
export function scanMemoryValue(value: unknown): string | undefined {
  if (typeof value === "string") return secretRules(value)[0];
  if (value && typeof value === "object") {
    for (const [key, child] of Object.entries(value)) {
      const rule = secretRules(key)[0] ?? scanMemoryValue(child);
      if (rule) return rule;
    }
  }
  return undefined;
}

/** Serialize reviews of the same item and reject changes made during confirmation. */
export async function transitionMemory(
  root: string,
  before: MemoryItem,
  after: MemoryItem,
  replacement?: MemoryItem,
) {
  const next = checkedMemoryItem(after);
  const fresh = replacement && checkedMemoryItem(replacement);
  if (
    before.id !== next.id ||
    (fresh
      ? before.status !== "approved" ||
        next.status !== "superseded" ||
        next.supersededBy !== fresh.id ||
        fresh.status !== "approved"
      : before.status !== "proposed" ||
        !["approved", "rejected"].includes(next.status))
  ) {
    throw new MemoryRefusal("Invalid memory transition.");
  }
  const directory = memoryDirectory(root);
  const file = path.join(directory, before.id + ".json");
  await resolveContainedProjectPath(root, file);
  const temp = file + ".pending";
  const lock = await open(temp, "wx");
  try {
    if (
      !(await lstat(file)).isFile() ||
      !isDeepStrictEqual(
        memoryItemSchema.parse(JSON.parse(await readFile(file, "utf8"))),
        before,
      )
    ) {
      throw new MemoryRefusal(
        "Memory changed during review. Reload and try again.",
      );
    }
    await lock.writeFile(serialize(next));
    await lock.close();
    if (fresh) await createMemoryItem(root, fresh);
    try {
      await rename(temp, file);
    } catch (error) {
      if (fresh) await rm(path.join(directory, fresh.id + ".json"));
      throw error;
    }
  } finally {
    await lock.close();
    await rm(temp, { force: true });
  }
}
