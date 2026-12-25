import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { z } from "zod";

import { resolveStateDirectoryPath } from "../core/state-directory.js";
import { VERSION_PATTERN } from "./releases.js";

/**
 * The Priozar version a project last reviewed its upgrade actions at. It is a
 * file of its own, not a field in the state metadata, because that schema is
 * strict and an older Priozar would refuse a project with an extra field.
 */
const recordSchema = z.object({
  schemaVersion: z.literal(1),
  reviewedVersion: z.string().regex(new RegExp(`^${VERSION_PATTERN}$`)),
  reviewedAt: z.string(),
});

export type UpgradeRecord = z.infer<typeof recordSchema>;

export function upgradeRecordPath(projectRoot: string): string {
  return path.join(resolveStateDirectoryPath(projectRoot), "upgrade.json");
}

/** The recorded version, or undefined when none is recorded or the file is unreadable. */
export async function readUpgradeRecord(
  projectRoot: string,
): Promise<UpgradeRecord | undefined> {
  try {
    const raw = await readFile(upgradeRecordPath(projectRoot), "utf8");
    const parsed = recordSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

export async function writeUpgradeRecord(
  projectRoot: string,
  reviewedVersion: string,
  now: () => Date = () => new Date(),
): Promise<UpgradeRecord> {
  const record = recordSchema.parse({
    schemaVersion: 1,
    reviewedVersion,
    reviewedAt: now().toISOString(),
  });
  const target = upgradeRecordPath(projectRoot);
  await mkdir(path.dirname(target), { recursive: true });
  const temporary = `${target}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  await rename(temporary, target);
  return record;
}
