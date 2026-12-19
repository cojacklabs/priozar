import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runAuditCommand } from "../src/commands/audit.js";
import { runInitCommand } from "../src/commands/init.js";
import { EXIT_CODE } from "../src/core/errors.js";
import { checkProjectProfile } from "../src/profile/check.js";
import { evaluateProfile } from "../src/profile/evaluate.js";
import type {
  ProfileException,
  ProfileRule,
  ProjectProfile,
} from "../src/profile/schemas.js";
import { runQualityGate } from "../src/quality/service.js";
import {
  authRule,
  createFixture,
  git,
  type Fixture,
} from "./profile-helpers.js";

const profile = (
  mode: "legacy" | "strict",
  rules: ProfileRule[],
  exceptions: ProfileException[] = [],
): ProjectProfile => ({
  schemaVersion: "1",
  profileVersion: 2,
  mode,
  applies: { mobile: false, payments: false },
  rules,
  askFirst: [],
  exceptions,
});
const exception = (status: "proposed" | "approved"): ProfileException => ({
  ruleId: "stack.auth",
  reason: "r",
  status,
  proposedAt: "2026-12-15T00:00:00.000Z",
  approvedAt: null,
  decisionId: null,
});
const none = {
  dependencies: new Set<string>(),
  unreadable: [] as string[],
  branches: null,
};
const met = {
  dependencies: new Set(["example-auth-sdk"]),
  unreadable: [] as string[],
  branches: null,
};
const manual: ProfileRule = { ...authRule, check: { kind: "manual" } };

describe("evaluateProfile", () => {
  it.each([
    ["legacy", "must", "broken", "warning"],
    ["strict", "must", "broken", "fail"],
    ["legacy", "should", "broken", "warning"],
    ["strict", "should", "broken", "warning"],
    ["legacy", "must", "met", "pass"],
    ["strict", "must", "met", "pass"],
    ["legacy", "must", "uncheckable", "not-verified"],
    ["strict", "must", "uncheckable", "not-verified"],
  ] as const)(
    "in %s mode a %s rule that is %s is %s",
    (mode, level, state, result) => {
      const rule = { ...(state === "uncheckable" ? manual : authRule), level };
      expect(
        evaluateProfile(profile(mode, [rule]), state === "met" ? met : none)[0]
          ?.result,
      ).toBe(result);
    },
  );

  it("does not check a prefer rule", () => {
    const rule = { ...authRule, level: "prefer" as const };
    expect(evaluateProfile(profile("strict", [rule]), none)).toEqual([]);
  });

  it("keeps a must rule failing while its exception is only proposed", () => {
    const value = profile("strict", [authRule], [exception("proposed")]);
    expect(evaluateProfile(value, none)[0]?.result).toBe("fail");
  });

  it("passes a rule with an approved exception", () => {
    const value = profile("strict", [authRule], [exception("approved")]);
    expect(evaluateProfile(value, none)[0]?.result).toBe("pass");
  });

  it("does not fail a dependency rule when the project declares dependencies in a format it cannot read", () => {
    const foreign = { ...none, unreadable: ["requirements.txt"] };
    const [result] = evaluateProfile(profile("strict", [authRule]), foreign);
    expect(result?.result).toBe("not-verified");
    expect(result?.reason).toContain("requirements.txt");
  });

  it("passes a dependency rule that is met even when other manifests cannot be read", () => {
    const foreign = { ...met, unreadable: ["requirements.txt"] };
    expect(
      evaluateProfile(profile("strict", [authRule]), foreign)[0]?.result,
    ).toBe("pass");
  });

  it("passes a mobile rule when the project is not a mobile app", () => {
    const rule = { ...authRule, appliesWhen: "mobile" as const };
    expect(evaluateProfile(profile("strict", [rule]), none)[0]?.result).toBe(
      "pass",
    );
  });
});

describe("checking a project", () => {
  let f: Fixture;
  const json = async (file: string, value: unknown) => {
    await mkdir(path.dirname(path.join(f.project, file)), { recursive: true });
    await writeFile(path.join(f.project, file), JSON.stringify(value));
  };
  const results = async () =>
    (await checkProjectProfile(f.project))?.map((item) => item.result);
  const audit = () =>
    runAuditCommand({ args: [], output: f.output, startDirectory: f.project });

  beforeEach(async () => {
    f = await createFixture();
    await f.setRules([authRule]);
    await f.run(["apply", "--mode", "strict"]);
  });
  afterEach(() => f.cleanup());

  it("finds a dependency in a nested package.json", async () => {
    await json("apps/api/package.json", {
      dependencies: { "example-auth-sdk": "1" },
    });
    expect(await results()).toEqual(["pass"]);
  });

  it("finds a dependency in composer.json", async () => {
    await f.run(["apply"]);
    await json("composer.json", { require: { "example-auth-sdk": "1" } });
    expect(await results()).toEqual(["pass"]);
  });

  it("ignores node_modules and vendor", async () => {
    for (const directory of ["node_modules/x", "vendor/x"]) {
      await json(`${directory}/package.json`, {
        dependencies: { "example-auth-sdk": "1" },
      });
    }
    expect(await results()).toEqual(["fail"]);
  });

  it("reports branch rules as not verified outside Git", async () => {
    await f.cleanup();
    f = await createFixture();
    await f.setRules([
      { ...authRule, check: { kind: "branches", names: ["dev", "main"] } },
    ]);
    await f.run(["apply", "--mode", "strict"]);
    expect(await results()).toEqual(["not-verified"]);
    await git(f.project, "init", "-q", "-b", "main");
    await git(f.project, "commit", "-qm", "a", "--allow-empty");
    await git(f.project, "branch", "dev");
    // Both branches exist, but only here: with no origin they cannot be verified.
    expect(await results()).toEqual(["not-verified"]);
  });

  it("counts a branch only when it exists on origin", async () => {
    await f.cleanup();
    f = await createFixture();
    await f.setRules([
      { ...authRule, check: { kind: "branches", names: ["dev", "main"] } },
    ]);
    await f.run(["apply", "--mode", "strict"]);
    const remote = await mkdtemp(path.join(os.tmpdir(), "profile-remote-"));
    try {
      await git(remote, "init", "-q", "--bare");
      await git(f.project, "init", "-q", "-b", "main");
      await git(f.project, "commit", "-qm", "a", "--allow-empty");
      await git(f.project, "remote", "add", "origin", remote);
      await git(f.project, "push", "-q", "origin", "main");
      expect(await results()).toEqual(["fail"]);
      await git(f.project, "branch", "dev");
      expect(await results()).toEqual(["fail"]);
      await git(f.project, "push", "-q", "origin", "dev");
      expect(await results()).toEqual(["pass"]);
    } finally {
      await rm(remote, { recursive: true, force: true });
    }
  });

  it.each([
    ["requirements.txt", "example-auth-sdk>=1\n"],
    ["pyproject.toml", '[project]\ndependencies = ["example-auth-sdk"]\n'],
    ["go.mod", "module x\nrequire example-auth-sdk v1.0.0\n"],
    ["Cargo.toml", '[dependencies]\nexample-auth-sdk = "1"\n'],
    [
      "pom.xml",
      "<dependency><artifactId>example-auth-sdk</artifactId></dependency>",
    ],
    [
      "build.gradle.kts",
      'dependencies { implementation("org.example:example-auth-sdk:1") }',
    ],
    ["pubspec.yaml", "dependencies:\n  example-auth-sdk: ^1.0.0\n"],
    [
      "Package.swift",
      '.package(url: "https://example.com/example-auth-sdk.git", from: "1")',
    ],
    ["Gemfile", "gem 'example-auth-sdk'\n"],
    [
      "App.csproj",
      '<PackageReference Include="example-auth-sdk" Version="1" />',
    ],
  ])("judges a project with %s by what it declares", async (file, declared) => {
    await writeFile(path.join(f.project, file), "");
    expect(await results()).toEqual(["fail"]);
    await writeFile(path.join(f.project, file), declared);
    expect(await results()).toEqual(["pass"]);
  });

  it("reports not verified, not failed, for a manifest it cannot read", async () => {
    await writeFile(path.join(f.project, "deno.json"), "{}");
    expect(await results()).toEqual(["not-verified"]);
    expect(await audit()).toBe(EXIT_CODE.success);
  });

  it("reads a tracked manifest of another stack in Git", async () => {
    await git(f.project, "init", "-q");
    await mkdir(path.join(f.project, "service"), { recursive: true });
    await writeFile(
      path.join(f.project, "service", "go.mod"),
      "module x\nrequire example-auth-sdk v1.0.0\n",
    );
    await git(f.project, "add", "service/go.mod");
    expect(await results()).toEqual(["pass"]);
  });

  it("still fails when the readable manifests lack the dependency and no other stack is present", async () => {
    await json("package.json", { dependencies: { other: "1" } });
    expect(await results()).toEqual(["fail"]);
  });

  it("ignores manifests of another stack in sample and dependency folders", async () => {
    for (const directory of [
      "examples",
      "node_modules/x",
      "vendor/y",
      "venv/lib",
      "target/debug",
      "Pods/z",
    ]) {
      await mkdir(path.join(f.project, directory), { recursive: true });
      await writeFile(
        path.join(f.project, directory, "requirements.txt"),
        "example-auth-sdk\n",
      );
    }
    expect(await results()).toEqual(["fail"]);
  });

  it("works with no user profile on the machine", async () => {
    await rm(path.join(f.home, ".priozar"), { recursive: true });
    expect(await results()).toEqual(["fail"]);
    expect(await audit()).toBe(EXIT_CODE.conflict);
    expect(f.out.join("\n")).toContain("stack.auth");
  });

  it("fails and names the field for an invalid project copy", async () => {
    await json(".priozar/state/profile.json", { mode: "loose" });
    expect(await audit()).toBe(EXIT_CODE.invalidState);
    expect(f.out.join("\n")).toContain("mode");
  });

  it("adds a profile result to the gate only when a copy exists", async () => {
    await rm(path.join(f.project, ".priozar"), { recursive: true });
    await git(f.project, "init", "-q");
    await runInitCommand({
      args: [],
      output: f.output,
      startDirectory: f.project,
    });
    const gate = async () =>
      (await runQualityGate({ projectRoot: f.project, commands: [] })).checks;
    expect((await gate()).map((check) => check.id)).not.toContain("profile");
    await f.run(["apply", "--mode", "strict"]);
    expect(await gate()).toContainEqual(
      expect.objectContaining({ id: "profile", status: "fail" }),
    );
  });
});
