import { randomUUID } from "node:crypto";
import {
  lstat,
  mkdir,
  open,
  readdir,
  readFile,
  rename,
  rm,
} from "node:fs/promises";
import path from "node:path";

import { PriozarError, EXIT_CODE } from "../core/errors.js";
import { resolveContainedProjectPath } from "../core/paths.js";
import type { AgentAdapterContext } from "./adapter.js";

export interface ManagedInstructionBlock {
  fileName: string;
  startMarker: string;
  endMarker: string;
  content: string;
}

interface LocatedBlock {
  start: number;
  end: number;
}

/** Finds the managed block between its markers. */
function locateBlock(
  content: string,
  block: ManagedInstructionBlock,
): LocatedBlock | "malformed" | undefined {
  const start = content.indexOf(block.startMarker);
  const end = content.indexOf(block.endMarker);
  if (start >= 0 !== end >= 0 || (start >= 0 && end < start)) {
    return "malformed";
  }
  return start >= 0 ? { start, end } : undefined;
}

export type ManagedInstructionStatus =
  "absent" | "configured" | "outdated" | "malformed";

export async function resolveAgentPath(
  context: AgentAdapterContext,
  projectRelativePath: string,
): Promise<string> {
  const resolved = await resolveContainedProjectPath(
    context.projectRoot,
    projectRelativePath,
  );
  return resolved.absolutePath;
}

export async function pathExists(candidatePath: string): Promise<boolean> {
  try {
    await lstat(candidatePath);
    return true;
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return false;
    }
    throw error;
  }
}

export async function readOptionalText(
  filePath: string,
): Promise<string | undefined> {
  try {
    return await readFile(filePath, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      return undefined;
    }
    throw error;
  }
}

/**
 * Moves a rule file that an earlier release wrote under another name to the
 * current name, so the agent does not load the same rule twice. The file is
 * recognised by its managed markers, and any text around them is kept.
 */
export async function adoptRenamedRule(
  context: AgentAdapterContext,
  block: ManagedInstructionBlock,
): Promise<boolean> {
  const target = await resolveAgentPath(context, block.fileName);
  if (await pathExists(target)) return false;
  const directory = path.posix.dirname(block.fileName);
  const absoluteDirectory = await resolveAgentPath(context, directory);
  if (!(await pathExists(absoluteDirectory))) return false;
  const entries = await readdir(absoluteDirectory, { withFileTypes: true });
  for (const entry of entries) {
    if (
      !entry.isFile() ||
      path.extname(entry.name) !== path.extname(block.fileName)
    ) {
      continue;
    }
    const candidate = path.join(absoluteDirectory, entry.name);
    const located = locateBlock(await readFile(candidate, "utf8"), block);
    if (located && located !== "malformed") {
      await rename(candidate, target);
      return true;
    }
  }
  return false;
}

export function inspectManagedInstructionBlock(
  existing: string | undefined,
  block: ManagedInstructionBlock,
): ManagedInstructionStatus {
  if (existing === undefined) {
    return "absent";
  }
  const located = locateBlock(existing, block);
  if (located === "malformed") {
    return "malformed";
  }
  if (!located) {
    return "absent";
  }
  return existing.includes(block.content) ? "configured" : "outdated";
}

export function mergeManagedInstructionBlock(
  existing: string | undefined,
  block: ManagedInstructionBlock,
): string {
  const status = inspectManagedInstructionBlock(existing, block);
  if (status === "malformed") {
    throw new PriozarError(
      "INVALID_STATE",
      `${block.fileName} contains an incomplete Priozar managed block`,
      { exitCode: EXIT_CODE.invalidState },
    );
  }
  const content = existing?.replace(/\s+$/, "") ?? "";
  const located = locateBlock(content, block);
  if (located && located !== "malformed") {
    const after = located.end + block.endMarker.length;
    return `${content.slice(0, located.start)}${block.content}${content.slice(after)}\n`;
  }
  return `${content ? `${content}\n\n` : ""}${block.content}\n`;
}

export async function atomicWriteText(
  destinationPath: string,
  content: string,
  temporaryId: () => string = randomUUID,
): Promise<void> {
  const temporaryPath = `${destinationPath}.${temporaryId()}.tmp`;
  await mkdir(path.dirname(destinationPath), { recursive: true });
  try {
    const handle = await open(temporaryPath, "wx");
    try {
      await handle.writeFile(content, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }
    await rename(temporaryPath, destinationPath);
  } finally {
    await rm(temporaryPath, { force: true });
  }
}
