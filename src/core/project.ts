import { readdir, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { isManifestName } from "./known-manifests.js";
import { PriozarError, EXIT_CODE, ProjectNotFoundError } from "./errors.js";

export type ProjectMarker = "priozar" | "git" | "package";

export interface ProjectRoot {
  path: string;
  marker: ProjectMarker;
}

export interface DiscoverProjectOptions {
  startDirectory: string;
}

async function pathExists(candidatePath: string): Promise<boolean> {
  try {
    await stat(candidatePath);
    return true;
  } catch (error) {
    if (
      error instanceof Error &&
      "code" in error &&
      (error.code === "ENOENT" || error.code === "ENOTDIR")
    ) {
      return false;
    }

    throw new PriozarError(
      "FILESYSTEM_ERROR",
      `Unable to inspect ${candidatePath}`,
      {
        cause: error,
        details: { path: candidatePath },
        exitCode: EXIT_CODE.filesystem,
      },
    );
  }
}

/** True when the folder holds a manifest of any known stack. */
async function hasKnownManifest(directory: string): Promise<boolean> {
  try {
    return (await readdir(directory)).some(isManifestName);
  } catch {
    return false;
  }
}

async function resolveStartDirectory(startPath: string): Promise<string> {
  const absolutePath = path.resolve(startPath);

  try {
    const startStat = await stat(absolutePath);
    return startStat.isDirectory() ? absolutePath : path.dirname(absolutePath);
  } catch (error) {
    throw new PriozarError(
      "FILESYSTEM_ERROR",
      `Unable to access project search path ${absolutePath}`,
      {
        cause: error,
        details: { path: absolutePath },
        exitCode: EXIT_CODE.filesystem,
      },
    );
  }
}

// The home directory's .priozar is the registry of projects. It is a project
// only when someone has set one up there.
async function hasProjectState(directory: string): Promise<boolean> {
  const state = path.join(directory, ".priozar");
  return pathExists(
    directory === path.resolve(os.homedir())
      ? path.join(state, "state", "work.json")
      : state,
  );
}

export async function discoverProjectRoot(
  options: DiscoverProjectOptions,
): Promise<ProjectRoot> {
  const startDirectory = await resolveStartDirectory(options.startDirectory);
  let currentDirectory = startDirectory;
  let packageFallback: ProjectRoot | undefined;

  while (true) {
    if (await hasProjectState(currentDirectory)) {
      return { path: currentDirectory, marker: "priozar" };
    }

    if (await pathExists(path.join(currentDirectory, ".git"))) {
      return { path: currentDirectory, marker: "git" };
    }

    if (!packageFallback && (await hasKnownManifest(currentDirectory))) {
      packageFallback = { path: currentDirectory, marker: "package" };
    }

    const parentDirectory = path.dirname(currentDirectory);
    if (parentDirectory === currentDirectory) {
      break;
    }

    currentDirectory = parentDirectory;
  }

  if (packageFallback) {
    return packageFallback;
  }

  throw new ProjectNotFoundError(startDirectory);
}
