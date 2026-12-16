import { writeFile } from "node:fs/promises";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { EXIT_CODE } from "../src/core/errors.js";
import { profileStatusLine } from "../src/profile/project-store.js";
import {
  authRule,
  createFixture,
  git,
  type Fixture,
} from "./profile-helpers.js";

let f: Fixture;
const yes = async () => true;
beforeEach(async () => {
  f = await createFixture();
  await f.setRules([authRule]);
});
afterEach(() => f.cleanup());

const commit = async () => {
  await git(f.project, "init", "-q");
  await writeFile(path.join(f.project, "a.txt"), "a");
  await git(f.project, "add", "a.txt");
  await git(f.project, "commit", "-qm", "a");
};

describe("priozar profile apply", () => {
  it("copies the approved rules and version into the project", async () => {
    expect(await f.run(["apply", "--mode", "strict"])).toBe(EXIT_CODE.success);
    expect(await f.copy()).toMatchObject({
      profileVersion: 2,
      mode: "strict",
      applies: { mobile: false, payments: false },
      rules: [authRule],
      exceptions: [],
    });
  });

  it("asks for the mode and suggests strict for an empty project", async () => {
    const asked: string[] = [];
    const ask = async (question: string) => {
      asked.push(question);
      return true;
    };
    expect(await f.run(["apply"], ask)).toBe(EXIT_CODE.success);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain("strict");
    expect((await f.copy()).mode).toBe("strict");
  });

  it("asks for the mode and suggests legacy for a project with commits", async () => {
    await commit();
    const asked: string[] = [];
    const ask = async (question: string) => {
      asked.push(question);
      return true;
    };
    expect(await f.run(["apply"], ask)).toBe(EXIT_CODE.success);
    expect(asked).toHaveLength(1);
    expect(asked[0]).toContain("legacy");
    expect((await f.copy()).mode).toBe("legacy");
  });

  it("writes nothing when the suggested mode is declined", async () => {
    expect(await f.run(["apply"], async () => false)).toBe(EXIT_CODE.conflict);
    await expect(f.copy()).rejects.toThrow();
  });

  it("refuses with no mode and no terminal, and says how to choose one", async () => {
    expect(await f.run(["apply"])).toBe(EXIT_CODE.conflict);
    expect(f.out.join("\n")).toContain("--mode");
    await expect(f.copy()).rejects.toThrow();
  });

  it("refuses legacy without a terminal", async () => {
    expect(await f.run(["apply", "--mode", "legacy"])).toBe(EXIT_CODE.conflict);
    await expect(f.copy()).rejects.toThrow();
  });

  it("allows strict without a terminal", async () => {
    await commit();
    expect(await f.run(["apply", "--mode", "strict"])).toBe(EXIT_CODE.success);
  });

  it("refuses a mode change without a terminal", async () => {
    await f.run(["apply", "--mode", "strict"]);
    expect(await f.run(["mode", "legacy"])).toBe(EXIT_CODE.conflict);
    expect(await f.run(["apply", "--mode", "legacy"])).toBe(EXIT_CODE.conflict);
    expect((await f.copy()).mode).toBe("strict");
    expect(await f.run(["mode", "legacy"], yes)).toBe(EXIT_CODE.success);
    expect((await f.copy()).mode).toBe("legacy");
  });

  it("keeps mode and conditions on reapply", async () => {
    await f.run(["apply", "--mode", "legacy", "--mobile"], yes);
    await f.run(["apply"]);
    expect(await f.copy()).toMatchObject({
      mode: "legacy",
      applies: { mobile: true },
    });
  });

  it("needs a terminal to turn off mobile or payments", async () => {
    await f.run(["apply", "--mode", "strict", "--payments"]);
    expect(await f.run(["apply", "--no-payments"])).toBe(EXIT_CODE.conflict);
    expect((await f.copy()).applies.payments).toBe(true);
  });

  it("needs a terminal to leave out a condition that the profile has rules for", async () => {
    await f.cleanup();
    f = await createFixture();
    await f.setRules([{ ...authRule, appliesWhen: "mobile" }]);
    expect(await f.run(["apply", "--mode", "strict"])).toBe(EXIT_CODE.conflict);
    expect(await f.run(["apply", "--mode", "strict", "--mobile"])).toBe(0);
  });

  it("says when the user profile is newer than the project copy", async () => {
    await f.run(["apply", "--mode", "strict"]);
    expect(await profileStatusLine(f.project, f.home)).toBe(
      "Profile: v2 (strict)",
    );
    await f.run(["propose", path.join(f.home, "change.json")]);
    await f.run(["approve"], yes);
    expect(await profileStatusLine(f.project, f.home)).toBe(
      "Profile: v2 (strict) — v3 available",
    );
  });
});
