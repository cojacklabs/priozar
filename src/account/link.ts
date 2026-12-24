import { randomUUID } from "node:crypto";
import { lstat, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { FRAMEWORK_IDENTITY } from "@cojacklabs/priozar-protocol";
import { z } from "zod";

import { discoverProjectRoot } from "../core/project.js";
import { accountError } from "./oauth.js";
import { PROJECT_NAME } from "./memory.js";

/**
 * Which hosted project this folder uses. It holds a name and nothing else. The
 * server comes only from the stored sign-in, so a file in a repository can
 * never choose where a token is sent.
 */
const linkSchema = z.strictObject({
  projectId: z.string().regex(PROJECT_NAME),
});

export interface ProjectFolder {
  root: string;
  file: string;
}

export async function projectFolder(
  startDirectory: string,
): Promise<ProjectFolder> {
  const found = await discoverProjectRoot({ startDirectory });
  const state = path.join(found.path, FRAMEWORK_IDENTITY.stateDirectory);
  const entry = await lstat(state).catch(() => null);
  if (!entry?.isDirectory())
    throw accountError(
      "This folder is not a Priozar project. Run priozar init.",
    );
  return { root: found.path, file: path.join(state, "cloud.json") };
}

export async function readLink(folder: ProjectFolder): Promise<string | null> {
  let text: string;
  try {
    text = await readFile(folder.file, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw accountError(`Could not read ${folder.file}.`);
  }
  try {
    return linkSchema.parse(JSON.parse(text)).projectId;
  } catch {
    throw accountError(
      `${folder.file} is not valid. Run priozar cloud link again.`,
    );
  }
}

export async function writeLink(folder: ProjectFolder, projectId: string) {
  // Renamed into place, which replaces a link instead of following it.
  const temporary = `${folder.file}.${randomUUID()}.tmp`;
  await writeFile(temporary, `${JSON.stringify({ projectId }, null, 2)}\n`, {
    flag: "wx",
  });
  await rename(temporary, folder.file);
}
