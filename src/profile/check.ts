import { evaluateProfile, type RuleResult } from "./evaluate.js";
import { inspectProject } from "./inspect.js";
import { ProjectProfileStore } from "./project-store.js";

/** Null when the project has not adopted a profile. Throws on a bad copy. */
export async function checkProjectProfile(
  projectRoot: string,
): Promise<RuleResult[] | null> {
  const profile = await new ProjectProfileStore(projectRoot).read();
  if (!profile) return null;
  return evaluateProfile(profile, await inspectProject(projectRoot));
}
