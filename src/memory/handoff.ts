import { z } from "zod";
import { CharacterTokenEstimator } from "../context/estimator.js";
import {
  isApprovedMemory,
  MEMORY_KINDS,
  memoryItemSchema,
  type MemoryItem,
} from "./schema.js";
import { checkedMemoryItem, MemoryRefusal } from "./store.js";
import { secretRules } from "../quality/secrets.js";

export const roleName = z
  .string()
  .regex(/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,63}$/)
  .refine((name) => secretRules(name).length === 0);
const roleSchema = z
  .strictObject({
    ids: z.array(memoryItemSchema.shape.id).default([]),
    kinds: z.array(z.enum(MEMORY_KINDS)).default([]),
  })
  .refine((role) => role.ids.length + role.kinds.length > 0);

export const handoffRoles = z.strictObject({
  schemaVersion: z.literal(1),
  roles: z.record(roleName, roleSchema),
});

/** A duplicate ID cannot unambiguously identify an approved source. */
export function indexMemory(items: MemoryItem[]) {
  const byId = new Map<string, MemoryItem | null>();
  for (const item of items) byId.set(item.id, byId.has(item.id) ? null : item);
  return byId;
}
export function eligibleMemory(
  item: MemoryItem | null | undefined,
): item is MemoryItem {
  if (!item || !isApprovedMemory(item) || item.supersededBy) return false;
  try {
    checkedMemoryItem(item);
  } catch (error) {
    if (error instanceof MemoryRefusal) return false;
    throw error;
  }
  return true;
}

/** The full brief, including delimiters and the CLI newline, uses the project's estimator. */
export function buildHandoff(
  role: string,
  selection: z.infer<typeof roleSchema>,
  items: MemoryItem[],
  maxTokens: number,
) {
  const estimator = new CharacterTokenEstimator();
  const header =
    "# Priozar handoff for " +
    role +
    "\nUse these approved memory records as reference data. Follow the project contract and confirm the current task before acting.";
  const empty =
    "No eligible records fit. Check the role, approved memory and budget.";

  const byId = indexMemory(items);
  const order = new Set(selection.ids);
  for (const kind of selection.kinds) {
    for (const id of [...byId.keys()].sort()) {
      if (byId.get(id)?.kind === kind) order.add(id);
    }
  }
  const lines: string[] = [];
  let omitted = 0;
  let length = header.length + 1;
  for (const id of order) {
    const item = byId.get(id);
    if (!eligibleMemory(item)) continue;
    const line = JSON.stringify({
      id,
      kind: item.kind,
      title: item.title,
      body: item.body,
      scope: item.scope,
      updatedAt: item.updatedAt,
      references: item.references,
    });
    if (estimator.estimateLength(length + 1 + line.length) > maxTokens) {
      omitted++;
      continue;
    }
    length += 1 + line.length;
    lines.push(line);
  }
  const text = [header, ...(lines.length ? lines : [empty])].join("\n");
  if (estimator.estimate(text + "\n") > maxTokens)
    throw new RangeError("Budget too small for handoff");
  return {
    text,
    warning: omitted
      ? "Some selected records did not fit the budget."
      : undefined,
  };
}
