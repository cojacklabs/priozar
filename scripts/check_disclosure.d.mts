export interface TrackedFile {
  path: string;
  content: string;
}
export function findDisclosures(
  files: TrackedFile[],
  workspaceNames: Set<string>,
): string[];
export function trackedFiles(): TrackedFile[];
export function workspaceNames(files: TrackedFile[]): Set<string>;
