import { spawnSync } from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import manifest from "../package.json" with { type: "json" };
import bundle from "../packages/mcp/content/bundle.json" with { type: "json" };
import contract from "../packages/mcp/src/capabilities.json" with { type: "json" };

let root: string;
beforeEach(() => {
  // Keep the fixture under the workspace so Node can resolve the installed SDK.
  root = mkdtempSync(path.resolve("node_modules/priozar-fixture-"));
  mkdirSync(path.join(root, "dist"));
  for (const file of ["dist/cli.js", "dist/mcp.js", "package.json"])
    copyFileSync(file, path.join(root, file));
});
afterEach(() => rmSync(root, { recursive: true, force: true }));
function run(args: string, search = "") {
  const result = spawnSync(
    process.execPath,
    ["dist/cli.js", ...args.split(" ")],
    {
      cwd: root,
      env: { ...process.env, HOME: root, USERPROFILE: root, PATH: search },
      encoding: "utf8",
      timeout: 10000,
    },
  );
  expect(result.error).toBeUndefined();
  return result;
}
it("checks actual local discovery without initializing a project", () => {
  expect(run("mcp --version").stdout.trim()).toBe(
    "Priozar MCP " + manifest.version,
  );
  for (const args of ["doctor --mcp --installations", "mcp --verify"]) {
    const r = run(args);
    expect(r.status, r.stderr).toBe(0);
    expect(r.stdout).toContain("29 tools");
    expect(r.stdout).toContain(bundle.hash);
  }
  expect(readdirSync(root).sort()).toEqual(["dist", "package.json"]);
});
it("rejects a relabeled CLI even when the MCP and CLI agree", () => {
  writeFileSync(
    path.join(root, "package.json"),
    JSON.stringify({ ...manifest, version: "0.1.0" }),
  );
  for (const cmd of ["version", "doctor --installations", "mcp --verify"]) {
    const r = run(cmd);
    expect(r.status).not.toBe(0);
    expect(r.stderr).toMatch(/differs|mismatch/);
  }
});
it("fails before serving or reporting healthy when a bundle is missing or old", () => {
  const file = path.join(root, "dist/mcp.js");
  rmSync(file);
  expect(run("doctor").stderr).toContain("Cannot load");
  for (const [source, reason] of [
    ["export const serveMcp=()=>0", "version mismatch"],
    ['export const mcpBuild={version:"0.1.0"}', "version mismatch"],
    [
      "export const mcpBuild={version:" +
        JSON.stringify(manifest.version) +
        "}",
      "hash mismatch",
    ],
  ] as const) {
    writeFileSync(file, source);
    const r = run("mcp");
    expect(r.status).not.toBe(0);
    expect(r.stdout).toBe("");
    expect(r.stderr).toContain(reason);
  }
});
it("catches missing memory tools even if another tool preserves the count", () => {
  const names = [...contract.public, ...contract.project];
  for (const list of [
    names.filter((n) => !n.endsWith("_memory")),
    names.map((n) => (n === "get_memory" ? "unexpected" : n)),
  ]) {
    writeFileSync(
      path.join(root, "dist/mcp.js"),
      "export const mcpBuild=" +
        JSON.stringify({ version: manifest.version, bundleHash: bundle.hash }) +
        ";export const registeredNames=()=>" +
        JSON.stringify(list),
    );
    const r = run("doctor");
    expect(r.status).not.toBe(0);
    expect(r.stderr).toContain("get_memory");
  }
});
it.skipIf(process.platform === "win32")(
  "deduplicates PATH aliases without running wrappers",
  () => {
    const dirs = ["one", "alias", "two"].map((d) => path.join(root, d));
    for (const d of dirs) mkdirSync(d);
    for (const d of [dirs[0]!, dirs[2]!])
      writeFileSync(path.join(d, "priozar"), "#!/bin/sh\necho ran > marker\n", {
        mode: 0o755,
      });
    symlinkSync(path.join(dirs[0]!, "priozar"), path.join(dirs[1]!, "priozar"));
    const r = run("doctor --installations", dirs.join(path.delimiter));
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("Multiple launchers");
    expect(r.stdout).toContain('manifest "unknown"');
    expect(r.stdout).not.toContain("PATH 3:");
    expect(readdirSync(root)).not.toContain("marker");
  },
);
