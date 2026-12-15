import path from "node:path";

import { resolveStateDirectoryPath } from "../core/state-directory.js";
import { readProfileFile, writeProfileFile } from "./files.js";
import { projectProfileSchema, type ProjectProfile } from "./schemas.js";
import { ProfileStore } from "./store.js";

/** The committed copy of the profile that a project has adopted. */
export class ProjectProfileStore {
  private readonly filePath: string;

  constructor(projectRoot: string) {
    this.filePath = path.join(
      resolveStateDirectoryPath(projectRoot),
      "state",
      "profile.json",
    );
  }

  read(): Promise<ProjectProfile | null> {
    return readProfileFile(
      this.filePath,
      projectProfileSchema,
      "project profile",
    );
  }

  write(profile: ProjectProfile): Promise<void> {
    return writeProfileFile(this.filePath, projectProfileSchema.parse(profile));
  }
}

/** One status line, or null when the project has not adopted a profile. */
export async function profileStatusLine(
  projectRoot: string,
  homeDirectory?: string,
): Promise<string | null> {
  let copy: ProjectProfile | null;
  try {
    copy = await new ProjectProfileStore(projectRoot).read();
  } catch {
    return "Profile: invalid — run `priozar audit`";
  }
  if (!copy) return null;
  const user = await new ProfileStore(homeDirectory).read().catch(() => null);
  const newer =
    user && user.version > copy.profileVersion
      ? ` — v${user.version} available`
      : "";
  return `Profile: v${copy.profileVersion} (${copy.mode})${newer}`;
}
