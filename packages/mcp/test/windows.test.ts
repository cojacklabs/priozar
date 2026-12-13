import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterAll, describe, expect, it } from "vitest";

import { createLocalTools } from "../src/local-tools.js";

const made: string[] = [];
afterAll(async () => {
  for (const directory of made)
    await rm(directory, { recursive: true, force: true });
});

describe("local tools on Windows", () => {
  it("runs the CLI behind the npm command shim without a shell", async () => {
    const prefix = await mkdtemp(path.join(tmpdir(), "priozar-win-"));
    made.push(prefix);
    const bin = path.join(prefix, "node_modules/@cojacklabs/priozar/bin");
    await mkdir(bin, { recursive: true });
    await writeFile(path.join(prefix, "priozar.cmd"), "@echo off\n");
    await writeFile(
      path.join(bin, "priozar.js"),
      "console.log(`ran ${process.argv[2]}`);\n",
    );
    const status = createLocalTools({
      projectDirectory: prefix,
      platform: "win32",
      env: { Path: prefix },
    }).find((tool) => tool.name === "project_status")!;

    expect(await status.run({})).toBe("ran status");
  });
});
