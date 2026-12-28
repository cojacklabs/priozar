import { execFile } from "node:child_process";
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
