import { readFile, rm, writeFile } from "node:fs/promises";

import {
  parseSessionRecord,
  type SessionRecord,
} from "@cojacklabs/priozar-protocol";

import { checkCode } from "./check.js";
import { privatePath } from "./git.js";

// One per working copy, inside Git's own folder so it is never committed.
const stopFile = (root: string) =>
  privatePath(root, "priozar-pickup-stop.json");

/** Remembers that a pickup said stop, so the edit hook can hold to it. */
export async function holdEdits(root: string, record: SessionRecord) {
  const file = await stopFile(root);
  if (file) await writeFile(file, `${JSON.stringify(record)}\n`, "utf8");
}

export async function releaseEdits(root: string) {
  const file = await stopFile(root);
  if (file) await rm(file, { force: true });
}

/**
 * Why edits are still held, or undefined. The code is compared again each time,
 * so fixing the copy releases the hold.
 */
export async function heldBecause(root: string): Promise<string | undefined> {
  const file = await stopFile(root);
  if (!file) return undefined;
  let record: SessionRecord;
  try {
    record = parseSessionRecord(JSON.parse(await readFile(file, "utf8")));
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      return undefined;
    return `The last pickup said to stop, but what it saved cannot be read. Run priozar handoff pickup again.`;
  }
  const check = await checkCode(root, record);
  if (check.proceed) {
    await releaseEdits(root);
    return undefined;
  }
  return `${check.message}\nThis comes from picking up ${record.id}. If the person says to continue anyway, run priozar handoff pickup ${record.id} --proceed.`;
}
