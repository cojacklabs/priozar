import { unlink } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { EXIT_CODE, PriozarError } from "../core/errors.js";
import { resolveStateDirectoryPath } from "../core/state-directory.js";
import { readProfileFile, writeProfileFile } from "./files.js";
import {
  profileChangeSchema,
  userProfileSchema,
  type ProfileChange,
  type UserProfile,
} from "./schemas.js";

function invalid(message: string): PriozarError {
  return new PriozarError("INVALID_STATE", message, {
    exitCode: EXIT_CODE.invalidState,
  });
}

/** The user's profile, above any one project. */
export class ProfileStore {
  private readonly profilePath: string;
  private readonly proposalPath: string;

  constructor(homeDirectory = os.homedir()) {
    const directory = resolveStateDirectoryPath(homeDirectory);
    this.profilePath = path.join(directory, "profile.json");
    this.proposalPath = path.join(directory, "profile.proposed.json");
  }

  read(): Promise<UserProfile | null> {
    return readProfileFile(this.profilePath, userProfileSchema, "profile");
  }

  proposal(): Promise<ProfileChange | null> {
    return readProfileFile(
      this.proposalPath,
      profileChangeSchema,
      "proposed profile",
    );
  }

  async init(): Promise<UserProfile> {
    if (await this.read()) throw invalid("A profile already exists.");
    const profile: UserProfile = {
      schemaVersion: "1",
      version: 1,
      rules: [],
      askFirst: [],
    };
    await writeProfileFile(this.profilePath, profile);
    return profile;
  }

  async propose(change: ProfileChange): Promise<void> {
    await writeProfileFile(this.proposalPath, change);
  }

  async approve(): Promise<UserProfile> {
    const [current, change] = await Promise.all([this.read(), this.proposal()]);
    if (!current) throw invalid("No profile. Run `priozar profile init`.");
    if (!change) throw invalid("There is no proposed change to approve.");
    const next: UserProfile = {
      schemaVersion: "1",
      version: current.version + 1,
      ...change,
    };
    await writeProfileFile(this.profilePath, next);
    await unlink(this.proposalPath);
    return next;
  }
}
