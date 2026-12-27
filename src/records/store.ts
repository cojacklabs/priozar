import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  parseSessionRecord,
  type SessionRecord,
} from "@cojacklabs/priozar-protocol";

import { resolveContainedProjectPath } from "../core/paths.js";
import { resolveStateDirectoryPath } from "../core/state-directory.js";
import { DEFAULT_AGENT_HANDOFF_DIRECTORY } from "../workflows/agent-handoff-store.js";

const directory = (root: string) =>
  path.join(resolveStateDirectoryPath(root), "records");

export const recordId = (session: string) =>
  `record.${session
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .slice(0, 150)}`;

async function readFrom(root: string, folder: string) {
  let names: string[];
  try {
    await resolveContainedProjectPath(root, folder);
    names = await readdir(folder);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT")
      return { records: [], unreadable: [] };
    throw error;
  }
  const records: SessionRecord[] = [];
  const unreadable: string[] = [];
  for (const name of names.filter((entry) => entry.endsWith(".json")).sort()) {
    try {
      const file = path.join(folder, name);
      await resolveContainedProjectPath(root, file);
      records.push(
        parseSessionRecord(JSON.parse(await readFile(file, "utf8"))),
      );
    } catch {
      unreadable.push(name);
    }
  }
  return { records, unreadable };
}

/** Records and older handoffs of a project, newest first. */
export async function loadRecords(root: string) {
  const found = await Promise.all([
    readFrom(root, directory(root)),
    readFrom(root, path.join(root, DEFAULT_AGENT_HANDOFF_DIRECTORY)),
  ]);
  return {
    records: found
      .flatMap((part) => part.records)
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt)),
    unreadable: found.flatMap((part) => part.unreadable),
  };
}

export async function writeRecord(
  root: string,
  record: SessionRecord,
): Promise<string> {
  const file = path.join(directory(root), `${record.id}.json`);
  await resolveContainedProjectPath(root, file);
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${process.pid}.tmp`;
  await writeFile(temporary, `${JSON.stringify(record, null, 2)}\n`, "utf8");
  await rename(temporary, file);
  return file;
}
