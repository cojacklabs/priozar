import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { confirmed, type Confirm } from "./confirm.js";
import type { ProfileMode, ProjectProfile, UserProfile } from "./schemas.js";

export interface ApplyRequest {
  mode?: ProfileMode;
  mobile?: boolean;
  payments?: boolean;
}

const STRENGTH = { prefer: 0, should: 1, must: 2 };

/** What a new copy would take away from the adopted one. */
function losses(current: ProjectProfile, user: UserProfile): string[] {
  const found: string[] = [];
  if (user.version < current.profileVersion) {
    found.push(`an older profile (v${user.version})`);
  }
  for (const rule of current.rules) {
    const next = user.rules.find((item) => item.id === rule.id);
    if (!next) found.push(`removing ${rule.id}`);
    else if (
      STRENGTH[next.level] < STRENGTH[rule.level] ||
      JSON.stringify(next.check) !== JSON.stringify(rule.check) ||
      (next.appliesWhen !== rule.appliesWhen && next.appliesWhen !== "always")
    ) {
      found.push(`changing ${rule.id}`);
    }
  }
  for (const item of current.askFirst) {
    if (!user.askFirst.includes(item)) found.push(`no longer asking: ${item}`);
  }
  return found;
}

async function hasCommits(projectRoot: string): Promise<boolean> {
  try {
    await promisify(execFile)("git", [
      "-C",
      projectRoot,
      "rev-parse",
      "--verify",
      "HEAD",
    ]);
    return true;
  } catch {
    return false;
  }
}

/**
 * Builds the project copy. With no mode given for a new copy, a person is
 * asked and the project's history decides which mode is suggested. Anything that loosens the rules needs a person:
 * choosing or switching to legacy, any later mode change, leaving out or
 * turning off a condition that the profile has rules for, and replacing the
 * copy with one that is older or drops or changes a rule.
 * Returns null when that agreement is missing.
 */
export async function adoptProfile(options: {
  projectRoot: string;
  user: UserProfile;
  current: ProjectProfile | null;
  request: ApplyRequest;
  confirm?: Confirm;
}): Promise<ProjectProfile | null> {
  const { user, current, request, confirm } = options;
  const asksForMode = !request.mode && !current;
  const mode =
    request.mode ??
    current?.mode ??
    ((await hasCommits(options.projectRoot)) ? "legacy" : "strict");

  const questions: string[] = [];
  if (current && mode !== current.mode) {
    questions.push(`Change this project from ${current.mode} to ${mode}?`);
  } else if (asksForMode) {
    questions.push(
      mode === "legacy"
        ? "Adopt in legacy mode, where broken rules only warn? (This project has commits.)"
        : "Adopt in strict mode, where a broken must rule fails and blocks done? (This project has no commits.)",
    );
  } else if (!current && mode === "legacy") {
    questions.push("Adopt in legacy mode, where broken rules only warn?");
  }

  const lost = current ? losses(current, user) : [];
  if (lost.length > 0) {
    questions.push(`Accept ${lost.join(", ")}?`);
  }

  const applies = {
    mobile: request.mobile ?? current?.applies.mobile ?? false,
    payments: request.payments ?? current?.applies.payments ?? false,
  };
  for (const condition of ["mobile", "payments"] as const) {
    const hasRules = user.rules.some((rule) => rule.appliesWhen === condition);
    const loosened = current
      ? current.applies[condition] && !applies[condition]
      : hasRules && !applies[condition];
    if (loosened) {
      questions.push(`Skip the ${condition} rules for this project?`);
    }
  }
  for (const question of questions) {
    if (!(await confirmed(question, confirm))) return null;
  }

  return {
    schemaVersion: "1",
    profileVersion: user.version,
    mode,
    applies,
    rules: user.rules,
    askFirst: user.askFirst,
    exceptions: current?.exceptions ?? [],
  };
}
