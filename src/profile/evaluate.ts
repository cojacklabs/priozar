import type { ProjectFacts } from "./inspect.js";
import type { ProfileRule, ProjectProfile } from "./schemas.js";

export interface RuleResult {
  ruleId: string;
  level: ProfileRule["level"];
  result: "pass" | "warning" | "fail" | "not-verified";
  reason: string;
}

function isMet(rule: ProfileRule, facts: ProjectFacts): boolean | null {
  const { check } = rule;
  if (check.kind === "dependency") {
    return check.anyOf.some((name) => facts.dependencies.has(name));
  }
  if (check.kind === "branches" && facts.branches) {
    const branches = facts.branches;
    return check.names.every((name) => branches.has(name));
  }
  return null;
}

/** Judges the checked rules. `prefer` rules are guidance and are left out. */
export function evaluateProfile(
  profile: ProjectProfile,
  facts: ProjectFacts,
): RuleResult[] {
  return profile.rules
    .filter((rule) => rule.level !== "prefer")
    .map((rule) => {
      const judged = (result: RuleResult["result"], reason: string) => ({
        ruleId: rule.id,
        level: rule.level,
        result,
        reason,
      });
      if (rule.appliesWhen !== "always" && !profile.applies[rule.appliesWhen]) {
        return judged("pass", "Does not apply to this project.");
      }
      const excepted = profile.exceptions.some(
        (item) => item.ruleId === rule.id && item.status === "approved",
      );
      if (excepted) return judged("pass", "Excepted.");
      const met = isMet(rule, facts);
      if (met === null) {
        return judged("not-verified", `Cannot check: ${rule.statement}`);
      }
      // Priozar reads only some dependency manifests. Where the project has
      // others, an absent package is not evidence that the rule is broken.
      if (
        !met &&
        rule.check.kind === "dependency" &&
        facts.unreadable.length > 0
      ) {
        return judged(
          "not-verified",
          `Cannot check ${rule.statement} because Priozar cannot read ${facts.unreadable.slice(0, 3).join(", ")}.`,
        );
      }
      if (met) return judged("pass", rule.statement);
      const blocks = rule.level === "must" && profile.mode === "strict";
      return judged(blocks ? "fail" : "warning", `Not met: ${rule.statement}`);
    });
}
