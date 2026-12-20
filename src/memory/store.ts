import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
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
    names = (await readdir(directory)).filter((name) => name.endsWith(".json"));
  } catch {
    return { items: [], skipped: [] };
  }
  const items: MemoryItem[] = [];
  const skipped: SkippedMemoryItem[] = [];
  for (const name of names.sort()) {
    let raw: unknown;
    try {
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
  const item = memoryItemSchema.parse(input);
  const refusal = repositoryStoreRefusal(item);
  if (refusal) throw new Error(refusal);
  const directory = memoryDirectory(projectRoot);
  await mkdir(directory, { recursive: true });
  await writeFile(
    path.join(directory, `${item.id}.json`),
    `${JSON.stringify(item, null, 2)}\n`,
    { encoding: "utf8", flag: "wx" },
  );
  return item;
}
