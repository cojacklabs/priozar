import { mkdir, readFile, readdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import {
  parseSessionRecord,
  type SessionRecord,
} from "@cojacklabs/priozar-protocol";

import { resolveContainedProjectPath } from "../core/paths.js";
import { resolveStateDirectoryPath } from "../core/state-directory.js";
import { DEFAULT_AGENT_HANDOFF_DIRECTORY } from "../workflows/agent-handoff-store.js";
import { fetchedFiles } from "./git.js";

const directory = (root: string) =>
  path.join(resolveStateDirectoryPath(root), "records");

// Where a session writes what it wants saved. The edit hook leaves it open, so
// saving a record needs no active task.
export const DRAFTS_DIRECTORY = ".priozar/drafts";

/** True for a JSON file in the drafts folder that stays inside the project. */
export async function isDraft(root: string, file: string): Promise<boolean> {
  const folder = path.join(root, DRAFTS_DIRECTORY);
  if (path.dirname(file) !== folder || !file.endsWith(".json")) return false;
  try {
    await resolveContainedProjectPath(root, file);
    return true;
  } catch {
    return false;
  }
}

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

async function readFetched(root: string, folder: string) {
  const relative = path.relative(root, folder).split(path.sep).join("/");
  const records: SessionRecord[] = [];
  for (const file of await fetchedFiles(root, relative)) {
    try {
      records.push(parseSessionRecord(JSON.parse(file)));
    } catch {
      // Someone else's branch: nothing here to repair.
    }
  }
  return records;
}

/**
 * Records and older handoffs of a project, newest first: the ones in this copy
 * and the ones on fetched remote branches.
 */
export async function loadRecords(root: string) {
  const folders = [
    directory(root),
    path.join(root, DEFAULT_AGENT_HANDOFF_DIRECTORY),
  ];
  const [here, fetched] = await Promise.all([
    Promise.all(folders.map((folder) => readFrom(root, folder))),
    Promise.all(folders.map((folder) => readFetched(root, folder))),
  ]);
  const newest = new Map<string, SessionRecord>();
  for (const record of [
    ...here.flatMap((part) => part.records),
    ...fetched.flat(),
  ]) {
    const kept = newest.get(record.id);
    if (!kept || record.updatedAt > kept.updatedAt)
      newest.set(record.id, record);
  }
  return {
    records: [...newest.values()].sort((left, right) =>
      right.updatedAt.localeCompare(left.updatedAt),
    ),
    unreadable: here.flatMap((part) => part.unreadable),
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
