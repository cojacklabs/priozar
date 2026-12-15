import { readFile, rm } from "node:fs/promises";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runInitCommand } from "../src/commands/init.js";
import { EXIT_CODE } from "../src/core/errors.js";
import {
  authRule,
  createFixture,
  git,
  type Fixture,
} from "./profile-helpers.js";

let f: Fixture;
const yes = async () => true;
const propose = (reason = "Laravel cannot use it") =>
  f.run(["except", "stack.auth", "--reason", reason]);
const decisions = async () =>
  JSON.parse(
    await readFile(
      path.join(f.project, ".priozar", "state", "decisions.json"),
      "utf8",
    ),
  ).data.decisions;

beforeEach(async () => {
  f = await createFixture();
  await rm(path.join(f.project, ".priozar"), { recursive: true });
  await git(f.project, "init", "-q");
  await runInitCommand({
    args: [],
    output: f.output,
    startDirectory: f.project,
  });
  await f.setRules([authRule]);
  await f.run(["apply", "--mode", "strict"]);
});
afterEach(() => f.cleanup());

describe("priozar profile except", () => {
  it("records a proposal with status proposed and no decision", async () => {
    expect(await propose()).toBe(EXIT_CODE.success);
    expect((await f.copy()).exceptions).toMatchObject([
      { ruleId: "stack.auth", status: "proposed", decisionId: null },
    ]);
    expect(await decisions()).toEqual([]);
  });

  it("refuses an unknown rule id or an empty reason", async () => {
    expect(await f.run(["except", "stack.none", "--reason", "x"])).toBe(
      EXIT_CODE.notFound,
    );
    expect(await propose("  ")).toBe(EXIT_CODE.usage);
    expect((await f.copy()).exceptions).toEqual([]);
  });

  it("refuses approval without a terminal", async () => {
    await propose();
    expect(await f.run(["except", "approve", "stack.auth"])).toBe(
      EXIT_CODE.conflict,
    );
    expect((await f.copy()).exceptions[0].status).toBe("proposed");
    expect(await decisions()).toEqual([]);
  });

  it("approves it and records one decision naming the rule and reason", async () => {
    await propose();
    expect(await f.run(["except", "approve", "stack.auth"], yes)).toBe(0);
    const [exception] = (await f.copy()).exceptions;
    const [decision, ...others] = await decisions();
    expect(others).toEqual([]);
    expect(exception).toMatchObject({
      status: "approved",
      decisionId: decision.id,
    });
    expect(decision.statement).toContain("stack.auth");
    expect(decision.reasoning).toBe("Laravel cannot use it");
  });

  it("does not replace an approved exception with a new proposal", async () => {
    await propose();
    await f.run(["except", "approve", "stack.auth"], yes);
    expect(await propose("something else")).toBe(EXIT_CODE.conflict);
    expect((await f.copy()).exceptions[0]).toMatchObject({
      status: "approved",
      reason: "Laravel cannot use it",
    });
  });
});
