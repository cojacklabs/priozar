import { existsSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

import type { LogWriter } from "../core/logger.js";
import { inspectAttachment } from "../workspace/attach-inspection.js";

/** The CLI's `main`, passed in so this module does not bundle a second one. */
export type CliMain = (
  args: readonly string[],
  output: LogWriter,
) => Promise<number>;

/**
 * The nearest directory holding project state. Like the CLI, it stops at a git
 * boundary. The home directory's `.priozar` is the registry, not a project.
 */
function projectRoot(directory: string): string | undefined {
  const home = path.resolve(homedir());
  let current = path.resolve(directory);
  for (;;) {
    const attached = [".priozar", ".autoforge"].some((state) =>
      existsSync(path.join(current, state, "state", "work.json")),
    );
    if (attached && current !== home) return current;
    const parent = path.dirname(current);
    if (existsSync(path.join(current, ".git")) || parent === current) {
      return undefined;
    }
    current = parent;
  }
}

/** For a linked git worktree with no state of its own, where to go instead. */
async function worktreeAdvice(directory: string): Promise<string | undefined> {
  const inspection = await inspectAttachment(directory).catch(() => undefined);
  if (inspection?.repositoryKind !== "worktree") return undefined;
  return `This is a linked git worktree and Priozar keeps its state in the main checkout. Point the server there with: priozar mcp --project ${inspection.resolvedRoot}`;
}

/**
 * Runs one CLI command against the project and returns what it printed. A
 * non-zero exit is an answer, such as a failed gate, so it is returned too.
 */
export async function runPriozar(
  main: CliMain,
  projectDirectory: string,
  args: readonly string[],
): Promise<string> {
  const root = projectRoot(projectDirectory);
  if (!root) {
    const advice = await worktreeAdvice(projectDirectory);
    if (advice) return advice;
    if (args[0] !== "attach") {
      return `This project is not attached to Priozar yet. Run project_attach first. (${projectDirectory})`;
    }
  }
  const lines: string[] = [];
  const write = (message: string) => void lines.push(message);
  const code = await main([...args, "--project", root ?? projectDirectory], {
    stdout: write,
    stderr: write,
  });
  if (code !== 0) lines.push(`(exit code ${code})`);
  return lines.join("\n") || "Done.";
}
