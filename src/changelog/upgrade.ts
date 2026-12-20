import type { Release } from "./releases.js";

export type UpgradeLevel = "required" | "recommended" | "none";

export interface UpgradeAction {
  level: UpgradeLevel;
  text: string;
}

export interface UpgradeStep {
  version: string;
  date: string | null;
  actions: UpgradeAction[];
}

const ACTION = /^\*{0,2}(required|recommended|none)\*{0,2}:?\*{0,2}\s*(.*)$/i;

const ORDER: Record<UpgradeLevel, number> = {
  required: 0,
  recommended: 1,
  none: 2,
};

export function compareVersions(left: string, right: string): number {
  const a = left.split(".").map(Number);
  const b = right.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference;
  }
  return 0;
}

/** Reads the `Upgrade` section of one release. Items without a level are recommended. */
export function upgradeActions(release: Release): UpgradeAction[] {
  const section = release.sections.find(
    (candidate) => candidate.title.toLowerCase() === "upgrade",
  );
  if (!section) return [];
  return section.items
    .map((item): UpgradeAction => {
      const match = ACTION.exec(item.trim());
      return match
        ? {
            level: match[1]!.toLowerCase() as UpgradeLevel,
            text: match[2]!.trim(),
          }
        : { level: "recommended", text: item.trim() };
    })
    .sort((a, b) => ORDER[a.level] - ORDER[b.level]);
}

/**
 * The upgrade steps after `from`, up to and including `to`, oldest first, so
 * they can be applied in order. With no `from`, only the `to` release.
 */
export function collectUpgrade(
  releases: readonly Release[],
  to: string,
  from?: string,
): UpgradeStep[] {
  return releases
    .filter((release) =>
      from === undefined
        ? release.version === to
        : compareVersions(release.version, from) > 0 &&
          compareVersions(release.version, to) <= 0,
    )
    .sort((a, b) => compareVersions(a.version, b.version))
    .map((release) => ({
      version: release.version,
      date: release.date,
      actions: upgradeActions(release),
    }));
}

const LABEL: Record<UpgradeLevel, string> = {
  required: "REQUIRED",
  recommended: "recommended",
  none: "none",
};

export function formatUpgrade(
  steps: readonly UpgradeStep[],
  to: string,
  from?: string,
): string {
  const heading = from
    ? `Upgrade from ${from} to ${to}`
    : `Upgrade notes for ${to}`;
  if (steps.length === 0) {
    return from === to
      ? `Nothing to apply. Priozar ${to} is the version this project last reviewed.`
      : `${heading}\nNo releases to apply. Priozar ${to} is the latest this install knows.`;
  }
  const lines = [heading, ""];
  for (const step of steps) {
    lines.push(`${step.version}${step.date ? ` (${step.date})` : ""}`);
    if (step.actions.length === 0) lines.push("  none: no upgrade notes");
    for (const action of step.actions) {
      lines.push(`  ${LABEL[action.level]}: ${action.text}`);
    }
    lines.push("");
  }
  const required = steps.flatMap((step) =>
    step.actions.filter((action) => action.level === "required"),
  ).length;
  lines.push(
    required > 0
      ? `${required} required action(s). Ask the user before running any of them. This command only lists them.`
      : "No required actions.",
  );
  return lines.join("\n");
}
