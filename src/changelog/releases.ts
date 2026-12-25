export interface ReleaseSection {
  title: string;
  items: string[];
}

export interface Release {
  version: string;
  date: string | null;
  /** The paragraph under the heading, if the release has one. */
  summary: string;
  sections: ReleaseSection[];
}

/** `X.Y.Z`, or a pre-release such as `X.Y.Z-beta.1`. */
export const VERSION_PATTERN = String.raw`\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?`;

const HEADING = new RegExp(
  String.raw`^## \[(${VERSION_PATTERN})\](?: - (\d{4}-\d{2}-\d{2}))?\s*$`,
);

/** Semantic Versioning order: alpha, beta and rc come before the release. */
export function compareVersions(left: string, right: string): number {
  const [leftCore = "", leftPre] = left.split("-");
  const [rightCore = "", rightPre] = right.split("-");
  const a = leftCore.split(".").map(Number);
  const b = rightCore.split(".").map(Number);
  for (let index = 0; index < 3; index += 1) {
    const difference = (a[index] ?? 0) - (b[index] ?? 0);
    if (difference !== 0) return difference;
  }
  if (leftPre === rightPre) return 0;
  if (leftPre === undefined) return 1;
  if (rightPre === undefined) return -1;
  const [leftStage = "", leftNumber] = leftPre.split(".");
  const [rightStage = "", rightNumber] = rightPre.split(".");
  if (leftStage !== rightStage) return leftStage < rightStage ? -1 : 1;
  return Number(leftNumber) - Number(rightNumber);
}

/**
 * Reads the Priozar releases from a Keep a Changelog file, newest first.
 * Versions must go down, so reading stops at the first one that does not.
 * "Unreleased" is not a release and is left out.
 */
export function parseReleases(markdown: string): Release[] {
  const releases: Release[] = [];
  let current: { release: Release; lines: string[] } | undefined;

  const finish = (): void => {
    if (!current) return;
    const { release, lines } = current;
    const summary: string[] = [];
    let section: ReleaseSection | undefined;
    for (const line of lines) {
      const sectionMatch = /^### (.+?)\s*$/.exec(line);
      if (sectionMatch) {
        section = { title: sectionMatch[1]!, items: [] };
        release.sections.push(section);
      } else if (/^- /.test(line) && section) {
        section.items.push(line.slice(2).trim());
      } else if (/^\s+\S/.test(line) && section?.items.length) {
        const last = section.items.length - 1;
        section.items[last] = `${section.items[last]} ${line.trim()}`;
      } else if (!section && line.trim()) {
        summary.push(line.trim());
      }
    }
    release.summary = summary.join(" ");
    releases.push(release);
  };

  for (const line of markdown.split("\n")) {
    const heading = HEADING.exec(line);
    if (heading) {
      const version = heading[1]!;
      const previous = current?.release ?? releases.at(-1);
      if (previous && compareVersions(version, previous.version) >= 0) break;
      finish();
      current = {
        release: {
          version,
          date: heading[2] ?? null,
          summary: "",
          sections: [],
        },
        lines: [],
      };
    } else if (/^## /.test(line)) {
      finish();
      current = undefined;
    } else if (current) {
      current.lines.push(line);
    }
  }
  finish();
  return releases;
}

export function formatRelease(release: Release): string {
  const heading = release.date
    ? `Priozar ${release.version} (${release.date})`
    : `Priozar ${release.version}`;
  const body = release.sections.flatMap((section) => [
    "",
    `${section.title}:`,
    ...section.items.map((item) => `  - ${item}`),
  ]);
  return [
    heading,
    ...(release.summary ? ["", release.summary] : []),
    ...body,
  ].join("\n");
}

/** One release as Markdown, for pages that render it: sections under the summary. */
export function releaseBodyMarkdown(release: Release): string {
  return [
    ...(release.summary ? [release.summary] : []),
    ...release.sections.flatMap((section) => [
      `### ${section.title}`,
      section.items.map((item) => `- ${item}`).join("\n"),
    ]),
  ].join("\n\n");
}
