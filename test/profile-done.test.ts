import { rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { main } from "../src/cli/index.js";
import { EXIT_CODE } from "../src/core/errors.js";
import {
  authRule,
  createFixture,
  git,
  type Fixture,
} from "./profile-helpers.js";

let f: Fixture;
const yes = async () => true;
const priozar = (...args: string[]) => main(args, f.output);
const text = () => f.out.join("\n");
const idOf = (kind: string) =>
  new RegExp(`Added ${kind} (\\S+?)(?: |\\.\\s|\\.$)`, "m").exec(text())![1]!;
const decisionCount = async () => {
  f.out.length = 0;
  await priozar("why", "--history", "--query", "skip");
  return text();
};

beforeEach(async () => {
  f = await createFixture();
  vi.stubEnv("HOME", f.home);
  vi.spyOn(process, "cwd").mockReturnValue(f.project);
  await rm(path.join(f.project, ".priozar"), { recursive: true });
  await git(f.project, "init", "-q");
  await priozar("init");
  await priozar(
    "add",
    "issue",
    "--name",
    "Zed",
    "--description",
    "d",
    "--include",
    "src/**",
  );
  await priozar("start", "issue", "issue.zed");
  await f.setRules([authRule]);
});
afterEach(async () => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  await f.cleanup();
});

const finish = async () => {
  f.out.length = 0;
  return priozar("done", "--no-decision", "trivial");
};

describe("done with a profile", () => {
  it("is not blocked in strict by a dependency rule it cannot read in this stack", async () => {
    await writeFile(path.join(f.project, "deno.json"), "{}");
    await git(f.project, "add", "deno.json");
    await f.run(["apply", "--mode", "strict"]);
    expect(await finish()).toBe(EXIT_CODE.success);
  });

  it("passes in strict when a Go project declares the dependency", async () => {
    await writeFile(
      path.join(f.project, "go.mod"),
      "module example\nrequire example-auth-sdk v1.0.0\n",
    );
    await git(f.project, "add", "go.mod");
    await f.run(["apply", "--mode", "strict"]);
    expect(await finish()).toBe(EXIT_CODE.success);
  });

  it("refuses in strict when a Go project lacks the dependency", async () => {
    await writeFile(path.join(f.project, "go.mod"), "module example\n");
    await git(f.project, "add", "go.mod");
    await f.run(["apply", "--mode", "strict"]);
    expect(await finish()).toBe(EXIT_CODE.invalidState);
  });

  it("refuses in strict with a broken must rule and leaves the work active", async () => {
    await f.run(["apply", "--mode", "strict"]);
    expect(await finish()).toBe(EXIT_CODE.invalidState);
    expect(text()).toContain("stack.auth");
    f.out.length = 0;
    await priozar("status");
    expect(text()).toContain("issue.zed");
  });

  it("records no skip decision when it refuses", async () => {
    await f.run(["apply", "--mode", "strict"]);
    await finish();
    expect(await decisionCount()).not.toContain("Skipped documentation");
  });

  it("succeeds in legacy with the same break", async () => {
    await f.run(["apply", "--mode", "legacy"], yes);
    expect(await finish()).toBe(EXIT_CODE.success);
  });

  it("succeeds in strict once the exception is approved", async () => {
    await f.run(["apply", "--mode", "strict"]);
    await f.run(["except", "stack.auth", "--reason", "No sign-in here."]);
    expect(await finish()).toBe(EXIT_CODE.invalidState);
    await f.run(["except", "approve", "stack.auth"], yes);
    expect(await finish()).toBe(EXIT_CODE.success);
  });

  it("is unchanged without a project copy", async () => {
    expect(await finish()).toBe(EXIT_CODE.success);
  });

  it("refuses on an invalid project copy", async () => {
    await writeFile(
      path.join(f.project, ".priozar", "state", "profile.json"),
      "{}",
    );
    expect(await finish()).toBe(EXIT_CODE.invalidState);
  });
});
