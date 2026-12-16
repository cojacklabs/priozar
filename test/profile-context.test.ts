import { execFileSync } from "node:child_process";
import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { main } from "../src/cli/index.js";
import { createProjectTools } from "../src/mcp/tools.js";
import { authRule, createFixture, type Fixture } from "./profile-helpers.js";

let f: Fixture;
let project: string;
const yes = async () => true;
const tools = () => createProjectTools(project, main);
async function call(name: string, input: Record<string, unknown> = {}) {
  const tool = tools().find((item) => item.name === name);
  if (!tool) throw new Error(`No tool ${name}`);
  return tool.run(z.object(tool.inputShape).strict().parse(input));
}
const idIn = (text: string) => /Added \w+ (\S+)/.exec(text)![1]!;

beforeAll(async () => {
  f = await createFixture();
  vi.stubEnv("HOME", f.home);
  project = f.project;
  await rm(path.join(project, ".priozar"), { recursive: true });
  execGit();
  await call("project_attach");
  const feature = idIn(
    await call("add_work", { kind: "feature", name: "F", description: "d" }),
  );
  const phase = idIn(
    await call("add_work", {
      kind: "phase",
      name: "P",
      description: "d",
      featureId: feature,
    }),
  );
  const task = idIn(
    await call("add_work", {
      kind: "task",
      name: "Zebra",
      description: "Unrelated wording.",
      phaseId: phase,
      include: ["src/**"],
    }),
  );
  await call("start_work", { kind: "task", id: task });
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await f.cleanup();
});

function execGit() {
  execFileSync("git", ["init", "-q"], { cwd: project });
}

describe("the profile as agents see it", () => {
  it("adds no profile section without a copy", async () => {
    expect(await call("build_context")).not.toContain("## Profile");
  });

  it("lists rules, mode and ask-first items whatever the objective", async () => {
    const file = path.join(f.home, "change.json");
    await writeFile(
      file,
      JSON.stringify({
        rules: [authRule, { ...authRule, id: "stack.pay", level: "prefer" }],
        askFirst: ["Replacing a database"],
      }),
    );
    await f.run(["init"]);
    await f.run(["propose", file]);
    await f.run(["approve"], yes);
    await f.run(["apply", "--mode", "legacy"], yes);
    const packet = await call("build_context");
    expect(packet).toContain("## Profile");
    expect(packet).toContain("legacy");
    expect(packet).toContain("stack.auth");
    expect(packet).toContain("stack.pay");
    expect(packet).toContain("Replacing a database");
    expect(packet).toContain("New features follow the profile");
    expect(await call("project_status")).toContain("Profile: v2 (legacy)");
  });

  it("offers no tool that approves, applies or changes mode", () => {
    const names = tools().map((tool) => tool.name);
    expect(names).toContain("profile_audit");
    expect(names).toContain("propose_profile_exception");
    expect(names.join(" ")).not.toMatch(/approve|apply|mode/);
  });

  it("proposes an exception that does not yet count", async () => {
    await f.run(["mode", "strict"], yes);
    await call("propose_profile_exception", {
      ruleId: "stack.auth",
      reason: "Not yet.",
    });
    const copy = await readFile(
      path.join(project, ".priozar", "state", "profile.json"),
      "utf8",
    );
    expect(copy).toContain('"proposed"');
    expect(await call("profile_audit")).toContain("[FAIL] stack.auth");
    expect(await call("build_context")).toContain("not yet in effect");
  });
});
