import type { Decision } from "../decisions/schemas.js";

export interface CompileChangelogInput {
  decisions: readonly Decision[];
  sinceTimestamp: string;
}

const KIND_HEADINGS: Record<string, string> = {
  bugfix: "### Fixed",
  "feature-note": "### Added",
};

const KIND_ORDER = ["feature-note", "bugfix"] as const;

export function compileChangelogSection(input: CompileChangelogInput): string {
  const sinceMs = Date.parse(input.sinceTimestamp);
  const qualifying = input.decisions.filter(
    (decision) =>
      (decision.kind === "bugfix" || decision.kind === "feature-note") &&
      Date.parse(decision.createdAt) > sinceMs,
  );
  if (qualifying.length === 0) {
    return "";
  }

  const sections: string[] = [];
  for (const kind of KIND_ORDER) {
    const forKind = qualifying
      .filter((decision) => decision.kind === kind)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
    if (forKind.length === 0) {
      continue;
    }
    const bullets = forKind.map(
      (decision) => `- ${decision.statement} (${decision.id})`,
    );
    sections.push([KIND_HEADINGS[kind], "", ...bullets, ""].join("\n"));
  }
  return sections.join("\n");
}

// Any tool prefix is accepted, so a file that already has markers keeps them.
const START_MARKER = /<!-- ([a-z]+):changelog:start -->/;

export function upsertChangelogSection(
  existingChangelog: string,
  compiledSection: string,
): string {
  const start = START_MARKER.exec(existingChangelog);
  const bodyStart = start ? start.index + start[0].length : -1;
  const endIndex = start
    ? existingChangelog.indexOf(`<!-- ${start[1]}:changelog:end -->`, bodyStart)
    : -1;
  if (endIndex === -1) {
    throw new Error(
      "CHANGELOG.md is missing the priozar:changelog start/end markers required for compilation.",
    );
  }
  const before = existingChangelog.slice(0, bodyStart);
  const after = existingChangelog.slice(endIndex);
  const body =
    compiledSection.trim().length > 0
      ? `\n\n${compiledSection.trim()}\n\n`
      : "\n";
  return `${before}${body}${after}`;
}
