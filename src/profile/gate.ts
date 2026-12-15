import type { QualityGateCheck } from "../quality/schemas.js";
import { checkProjectProfile } from "./check.js";

/** The gate's view of the profile, or null when there is none. */
export async function profileGateCheck(
  projectRoot: string,
): Promise<QualityGateCheck | null> {
  let results;
  try {
    results = await checkProjectProfile(projectRoot);
  } catch (error) {
    return {
      id: "profile",
      status: "fail",
      message: error instanceof Error ? error.message : "Invalid profile.",
      findings: [],
    };
  }
  if (!results) return null;
  const broken = results.filter(
    (item) => item.result === "fail" || item.result === "warning",
  );
  return {
    id: "profile",
    status: results.some((item) => item.result === "fail")
      ? "fail"
      : broken.length > 0
        ? "warning"
        : "pass",
    message:
      broken.length > 0
        ? `Profile rules not met: ${broken.map((item) => item.ruleId).join(", ")}. Run \`priozar audit\`.`
        : "Profile rules are met.",
    findings: [],
  };
}
