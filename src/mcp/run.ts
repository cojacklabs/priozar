import { existsSync } from "node:fs";
import path from "node:path";

import { main } from "../cli/index.js";

function isAttached(directory: string): boolean {
  let current = path.resolve(directory);
  for (;;) {
    if (
      existsSync(path.join(current, ".priozar")) ||
      existsSync(path.join(current, ".autoforge"))
    ) {
      return true;
    }
    const parent = path.dirname(current);
    if (parent === current) return false;
    current = parent;
  }
}

/**
 * Runs one CLI command against the project and returns what it printed. A
 * non-zero exit is an answer, such as a failed gate, so it is returned too.
 */
export async function runPriozar(
  projectDirectory: string,
  args: readonly string[],
): Promise<string> {
  if (args[0] !== "attach" && !isAttached(projectDirectory)) {
    return `This project is not attached to Priozar yet. Run project_attach first. (${projectDirectory})`;
  }
  const lines: string[] = [];
  const write = (message: string) => void lines.push(message);
  const code = await main([...args, "--project", projectDirectory], {
    stdout: write,
    stderr: write,
  });
  if (code !== 0) lines.push(`(exit code ${code})`);
  return lines.join("\n") || "Done.";
}
