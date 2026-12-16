import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { EXIT_CODE } from "../src/core/errors.js";
import { checkProjectProfile } from "../src/profile/check.js";
import type { ProfileRule } from "../src/profile/schemas.js";
import {
  authRule,
  createFixture,
  git,
  type Fixture,
} from "./profile-helpers.js";

let f: Fixture;
const yes = async () => true;
const write = async (file: string, value: unknown) => {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(value));
};
const manifest = { dependencies: { "example-auth-sdk": "1" } };
const results = async () =>
  (await checkProjectProfile(f.project))?.map((item) => item.result);
const propose = async (rules: ProfileRule[], askFirst: string[] = []) => {
  const file = path.join(f.home, "next.json");
  await write(file, { rules, askFirst });
  await f.run(["propose", file]);
};

beforeEach(async () => {
  f = await createFixture();
  await f.setRules([authRule]);
  await f.run(["apply", "--mode", "strict"]);
});
afterEach(() => f.cleanup());

describe("reapplying cannot loosen the rules without a person", () => {
  const change = async (rules: ProfileRule[]) => {
    await propose(rules);
    await f.run(["approve"], yes);
  };

  it("refuses an empty older profile, as on a CI or cloud machine", async () => {
    await rm(path.join(f.home, ".priozar"), { recursive: true });
    await f.run(["init"]);
    expect(await f.run(["apply"])).toBe(EXIT_CODE.conflict);
    expect((await f.copy()).rules).toEqual([authRule]);
  });

  it.each([
    ["a removed rule", []],
    ["a lower level", [{ ...authRule, level: "should" as const }]],
    ["a changed check", [{ ...authRule, check: { kind: "manual" as const } }]],
    ["a narrower condition", [{ ...authRule, appliesWhen: "mobile" as const }]],
  ])("refuses %s", async (_name, rules) => {
    await change(rules);
    expect(await f.run(["apply"])).toBe(EXIT_CODE.conflict);
    expect((await f.copy()).rules).toEqual([authRule]);
    expect(await f.run(["apply", "--mobile"], yes)).toBe(EXIT_CODE.success);
  });

  it("accepts an added rule without a terminal", async () => {
    await change([authRule, { ...authRule, id: "stack.pay" }]);
    expect(await f.run(["apply"])).toBe(EXIT_CODE.success);
  });
});

describe("which manifests count", () => {
  beforeEach(async () => {
    await git(f.project, "init", "-q");
  });

  it("ignores an untracked manifest below the root", async () => {
    await write(path.join(f.project, "junk/package.json"), manifest);
    expect(await results()).toEqual(["fail"]);
    await git(f.project, "add", "junk/package.json");
    expect(await results()).toEqual(["pass"]);
  });

  it("counts an uncommitted root manifest in a new project", async () => {
    await write(path.join(f.project, "package.json"), manifest);
    expect(await results()).toEqual(["pass"]);
  });

  it.each(["test/fixtures/a", "examples/a", "dist"])(
    "ignores a tracked manifest under %s",
    async (directory) => {
      await write(path.join(f.project, directory, "package.json"), manifest);
      await git(f.project, "add", "-f", directory);
      expect(await results()).toEqual(["fail"]);
    },
  );
});

describe("approval covers only what was shown", () => {
  it("refuses a proposal swapped while the question is open", async () => {
    await propose([authRule, { ...authRule, id: "stack.pay" }]);
    const swap = async () => {
      await propose([]);
      return true;
    };
    expect(await f.run(["approve"], swap)).toBe(EXIT_CODE.invalidState);
    expect(f.out.join("\n")).toContain("changed");
  });

  it("refuses an exception reworded while the question is open", async () => {
    await f.run(["except", "stack.auth", "--reason", "first"]);
    const swap = async () => {
      await f.run(["except", "stack.auth", "--reason", "second"]);
      return true;
    };
    expect(await f.run(["except", "approve", "stack.auth"], swap)).toBe(
      EXIT_CODE.conflict,
    );
    expect((await f.copy()).exceptions[0].status).toBe("proposed");
  });
});
