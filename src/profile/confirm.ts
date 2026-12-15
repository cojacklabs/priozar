import { createInterface } from "node:readline/promises";

export type Confirm = (question: string) => Promise<boolean>;

/**
 * True only when a person agrees. Without a terminal on both ends the answer
 * is no, which keeps agents and MCP calls from approving their own changes.
 */
export async function confirmed(
  question: string,
  confirm?: Confirm,
): Promise<boolean> {
  if (confirm) return confirm(question);
  if (!process.stdin.isTTY || !process.stdout.isTTY) return false;
  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const answer = await terminal.question(`${question} [y/N] `);
    return answer.trim().toLowerCase() === "y";
  } finally {
    terminal.close();
  }
}
