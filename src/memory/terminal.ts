import { execFile } from "node:child_process";
import { createInterface } from "node:readline/promises";
import { promisify } from "node:util";
import { MemoryRefusal } from "./store.js";
import type { MemoryItem } from "./schema.js";

export function requireTerminal() {
  if (!process.stdin.isTTY || !process.stdout.isTTY)
    throw new MemoryRefusal("Human review requires terminal input and output.");
}

export async function authorName(root: string, override?: string) {
  const name =
    override ??
    (await promisify(execFile)("git", ["config", "user.name"], {
      cwd: root,
    }).then(
      (r) => r.stdout,
      () => "",
    ));
  if (!name.trim())
    throw new MemoryRefusal("Set git config user.name or supply --author.");
  return name.trim();
}

export async function confirmMemory(
  action: string,
  item: MemoryItem,
  previous?: MemoryItem,
) {
  requireTerminal();
  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    const phrase = action + " " + item.id;
    const preview = JSON.stringify({ previous, item }, null, 2);
    const answer = await terminal.question(
      preview + '\nType "' + phrase + '" to confirm: ',
    );
    if (answer !== phrase) throw new MemoryRefusal("Confirmation declined.");
  } finally {
    terminal.close();
  }
}

export async function stdinBody() {
  if (!process.stdin.isTTY) {
    const chunks: Buffer[] = [];
    for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
    return Buffer.concat(chunks).toString("utf8");
  }
  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  const lines: string[] = [];
  try {
    process.stdout.write(
      "Enter body. Finish with a single dot on its own line.\n",
    );
    for await (const line of terminal) {
      if (line === ".") break;
      lines.push(line);
    }
    return lines.join("\n");
  } finally {
    terminal.close();
  }
}
