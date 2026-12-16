import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import { runProfileCommand } from "../src/commands/profile.js";
import type { ProfileRule } from "../src/profile/schemas.js";

export const git = async (cwd: string, ...args: string[]) =>
  void (await promisify(execFile)("git", [
    "-C",
    cwd,
    "-c",
    "user.email=t@example.com",
    "-c",
    "user.name=t",
    ...args,
  ]));

export const authRule: ProfileRule = {
  id: "stack.auth",
  level: "must",
  statement: "Use the approved auth library.",
  appliesWhen: "always",
  check: { kind: "dependency", anyOf: ["example-auth-sdk"] },
};

export async function createFixture() {
  const home = await mkdtemp(path.join(os.tmpdir(), "profile-home-"));
  const project = await mkdtemp(path.join(os.tmpdir(), "profile-project-"));
  await mkdir(path.join(project, ".priozar", "state"), { recursive: true });
  const out: string[] = [];
  const output = {
    stdout: (line: string) => void out.push(line),
    stderr: (line: string) => void out.push(line),
  };
  const run = (
    args: string[],
    confirm?: (question: string) => Promise<boolean>,
  ) =>
    runProfileCommand({
      args,
      output,
      startDirectory: project,
      homeDirectory: home,
      ...(confirm ? { confirm } : {}),
    });
  const setRules = async (rules: ProfileRule[]) => {
    const file = path.join(home, "change.json");
    await writeFile(file, JSON.stringify({ rules, askFirst: [] }));
    await run(["init"]);
    await run(["propose", file]);
    await run(["approve"], async () => true);
  };
  const copy = async () =>
    JSON.parse(
      await readFile(
        path.join(project, ".priozar", "state", "profile.json"),
        "utf8",
      ),
    );
  const cleanup = async () => {
    await rm(home, { recursive: true, force: true });
    await rm(project, { recursive: true, force: true });
  };
  return { home, project, out, output, run, setRules, copy, cleanup };
}

export type Fixture = Awaited<ReturnType<typeof createFixture>>;
