import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { runProfileCommand } from "../src/commands/profile.js";
import { EXIT_CODE } from "../src/core/errors.js";

let home: string;
let out: string[];

beforeEach(async () => {
  home = await mkdtemp(path.join(os.tmpdir(), "profile-home-"));
  out = [];
});
afterEach(() => rm(home, { recursive: true, force: true }));

const output = {
  stdout: (line: string) => void out.push(line),
  stderr: (line: string) => void out.push(line),
};
const run = (args: string[], confirm?: () => Promise<boolean>) =>
  runProfileCommand({
    args,
    output,
    startDirectory: home,
    homeDirectory: home,
    ...(confirm ? { confirm } : {}),
  });
const read = async (name = "profile.json") =>
  JSON.parse(await readFile(path.join(home, ".priozar", name), "utf8"));
const rule = {
  id: "stack.auth",
  level: "must",
  statement: "Use the approved auth library.",
  appliesWhen: "always",
  check: { kind: "dependency", anyOf: ["example-auth-sdk"] },
};
async function proposal(value: unknown): Promise<string> {
  const file = path.join(home, "change.json");
  await writeFile(file, JSON.stringify(value));
  return file;
}

describe("priozar profile", () => {
  it("init creates version 1 with no rules", async () => {
    expect(await run(["init"])).toBe(EXIT_CODE.success);
    expect(await read()).toEqual({
      schemaVersion: "1",
      version: 1,
      rules: [],
      askFirst: [],
    });
  });

  it("rejects a proposal with a duplicate rule id and writes nothing", async () => {
    await run(["init"]);
    const file = await proposal({ rules: [rule, rule], askFirst: [] });
    expect(await run(["propose", file])).toBe(EXIT_CODE.invalidState);
    expect(out.join("\n")).toContain("stack.auth");
    await expect(read("profile.proposed.json")).rejects.toThrow();
  });

  it("propose leaves the approved profile unchanged", async () => {
    await run(["init"]);
    const file = await proposal({ rules: [rule], askFirst: [] });
    expect(await run(["propose", file])).toBe(EXIT_CODE.success);
    expect((await read()).rules).toEqual([]);
  });

  it("approve without a terminal is refused and changes nothing", async () => {
    await run(["init"]);
    await run(["propose", await proposal({ rules: [rule], askFirst: [] })]);
    expect(await run(["approve"])).not.toBe(EXIT_CODE.success);
    expect((await read()).version).toBe(1);
  });

  it("approve with confirmation applies the proposal as version 2 and removes it", async () => {
    await run(["init"]);
    await run(["propose", await proposal({ rules: [rule], askFirst: [] })]);
    expect(await run(["approve"], async () => true)).toBe(EXIT_CODE.success);
    expect(await read()).toMatchObject({ version: 2, rules: [rule] });
    await expect(read("profile.proposed.json")).rejects.toThrow();
  });

  it("rejects unknown keys such as apiKey", async () => {
    await run(["init"]);
    const file = await proposal({
      rules: [{ ...rule, apiKey: "secret" }],
      askFirst: [],
    });
    expect(await run(["propose", file])).toBe(EXIT_CODE.invalidState);
    expect(out.join("\n")).not.toContain("secret");
  });
});
