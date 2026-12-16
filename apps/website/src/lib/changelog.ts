import changelog from "../../../../CHANGELOG.md?raw";
import {
  parseReleases,
  releaseBodyMarkdown,
  type Release,
} from "../../../../src/changelog/releases.ts";
import { SITE_URL, versionAnchor } from "../data/site.js";

/** The Priozar releases, newest first, read from the repository changelog. */
export const RELEASES: readonly Release[] = parseReleases(changelog);

export const releaseId = (release: Release): string =>
  versionAnchor(release.version);

/** The changelog as plain Markdown, for agents and the .md route. */
export function changelogMarkdown(): string {
  return [
    "# Priozar changelog",
    `What changed in each release. In a terminal, run \`priozar changelog\`. Source: ${SITE_URL}/changelog`,
    ...RELEASES.flatMap((release) => [
      `## ${release.version}${release.date ? ` (${release.date})` : ""}`,
      releaseBodyMarkdown(release),
    ]),
    "",
  ].join("\n\n");
}
