import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

/** Output of one git command, or undefined when git says no. */
async function git(root: string, ...args: string[]) {
  try {
    const { stdout } = await execFileAsync("git", ["-C", root, ...args]);
    return stdout.trim();
  } catch {
    return undefined;
  }
}

// Priozar's own files change when a record is saved, so they are not "work".
const WORK = ["--", ".", ":(exclude).priozar"];

export async function repositoryState(root: string) {
  const head = await git(root, "rev-parse", "HEAD");
  if (!head) return undefined;
  const [branch, status, holding, person] = await Promise.all([
    git(root, "symbolic-ref", "--short", "-q", "HEAD"),
    git(root, "status", "--porcelain", ...WORK),
    git(root, "branch", "-r", "--contains", head),
    git(root, "config", "user.name"),
  ]);
  return {
    head,
    branch: branch || undefined,
    // A status that cannot be read counts as changed.
    dirty: status !== "",
    pushed: status === "" && Boolean(holding),
    person: person || undefined,
  };
}

export const hasCommit = async (root: string, commit: string) =>
  (await git(root, "cat-file", "-e", `${commit}^{commit}`)) !== undefined;

export const contains = async (root: string, commit: string) =>
  (await git(root, "merge-base", "--is-ancestor", commit, "HEAD")) !==
  undefined;

export const commitsSince = async (root: string, commit: string) =>
  (await git(root, "log", "--oneline", "--max-count=50", `${commit}..HEAD`)) ??
  "";

/**
 * Files in one folder as the fetched remote branches hold them. A copy that is
 * behind does not have the newest records in its working tree.
 */
export async function fetchedFiles(root: string, folder: string) {
  const refs = await git(
    root,
    "for-each-ref",
    "--sort=-committerdate",
    "--count=20",
    "--format=%(refname)",
    "refs/remotes",
  );
  const blobs = new Set<string>();
  for (const ref of refs ? refs.split("\n") : []) {
    const listed = await git(root, "ls-tree", ref, "--", `${folder}/`);
    for (const line of listed ? listed.split("\n") : []) {
      const found = /^100\d+ blob ([0-9a-f]+)\t.*\.json$/.exec(line);
      if (found) blobs.add(found[1]!);
    }
  }
  // ponytail: one git process per record; batch them if projects hold thousands.
  const files = await Promise.all(
    [...blobs].map((blob) => git(root, "cat-file", "blob", blob)),
  );
  return files.filter((file) => file !== undefined);
}

/** A file of this working copy that Git never commits. */
export async function privatePath(root: string, name: string) {
  const found = await git(root, "rev-parse", "--git-path", name);
  return found === undefined ? undefined : path.resolve(root, found);
}
