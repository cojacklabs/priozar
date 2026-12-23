// Runs a compiled executable in an empty repository, away from this checkout.
//   node scripts/verify_standalone.mjs <executable>
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

const executable = path.resolve(process.argv[2] ?? "dist-standalone/priozar");
const { version } = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);
const project = mkdtempSync(path.join(tmpdir(), "priozar-standalone-"));
const run = (command, ...args) =>
  execFileSync(command, args, {
    cwd: project,
    encoding: "utf8",
    env: { ...process.env, HOME: project, USERPROFILE: project },
    timeout: 120_000,
  });
const priozar = (...args) => run(executable, ...args);

try {
  run("git", "init", "--quiet");
  assert.match(priozar("version"), new RegExp(`Priozar ${version}`));
  assert.match(priozar("init"), /Initialized Priozar/);
  assert.match(priozar("status"), /Status: idle/);
  assert.match(priozar("changelog", version), new RegExp(version));
  assert.match(priozar("mcp", "--verify"), /\[PASS\] Local MCP discovery/);
  assert.match(priozar("doctor"), /Standalone executable; Node\.js is not/);
  assert.match(
    priozar("doctor", "--installations"),
    /Current standalone executable/,
  );
  assert.throws(
    () => priozar("update"),
    (error) => /releases\/latest/.test(error.stderr),
  );

  // A full work cycle, including the gate that fingerprints the program itself.
  priozar(
    "add",
    "issue",
    "--name",
    "demo",
    "--description",
    "demo",
    "--include",
    "a.txt",
  );
  priozar("start", "issue", "issue.demo");
  writeFileSync(path.join(project, "a.txt"), "demo\n");
  priozar("gate", "check");
  assert.match(priozar("done", "--no-decision", "smoke"), /Completed issue/);
  console.log(`Standalone executable ${version} passed.`);
} finally {
  rmSync(project, { recursive: true, force: true });
}
