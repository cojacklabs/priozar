import { DecisionService } from "../decisions/service.js";
import { createDecisionStore } from "../decisions/store.js";
import { createWorkStateStore } from "../state/kernel.js";
import type { ProfileException, ProjectProfile } from "./schemas.js";

/** Replaces an unapproved proposal. An approved exception is left alone. */
export function proposeException(
  profile: ProjectProfile,
  ruleId: string,
  reason: string,
  now: Date,
): ProjectProfile | null {
  const current = profile.exceptions.find((item) => item.ruleId === ruleId);
  if (current?.status === "approved") return null;
  const proposal: ProfileException = {
    ruleId,
    reason,
    status: "proposed",
    proposedAt: now.toISOString(),
    approvedAt: null,
    decisionId: null,
  };
  return {
    ...profile,
    exceptions: [
      ...profile.exceptions.filter((item) => item.ruleId !== ruleId),
      proposal,
    ],
  };
}

/** Marks a proposal approved and records why as a project decision. */
export async function approveException(
  projectRoot: string,
  profile: ProjectProfile,
  proposal: ProfileException,
  now: Date,
): Promise<ProjectProfile> {
  const { decision } = await new DecisionService(
    createDecisionStore(projectRoot),
    createWorkStateStore(projectRoot),
  ).record({
    statement: `This project is excepted from the profile rule ${proposal.ruleId}`,
    reasoning: proposal.reason,
    consequences: [`${proposal.ruleId} no longer applies to this project.`],
    scope: ["profile"],
    keywords: ["profile-exception"],
    relatedWork: [],
    kind: "architecture",
  });
  return {
    ...profile,
    exceptions: profile.exceptions.map((item) =>
      item.ruleId === proposal.ruleId
        ? {
            ...item,
            status: "approved",
            approvedAt: now.toISOString(),
            decisionId: decision.id,
          }
        : item,
    ),
  };
}
