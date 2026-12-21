import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const bin = process.cwd() + "/bin/priozar.js",
  home = mkdtempSync(tmpdir() + "/release311-"),
  repo = home + "/repo",
  clone = home + "/clone";
let cwd = repo;
const env = {
  ...process.env,
  HOME: home,
  PRIOZAR_TEST_BIN: bin,
  PRIOZAR_TEST_NODE: process.execPath,
};
for (const key of Object.keys(env)) if (key.startsWith("GIT_")) delete env[key];
// Linux CI only. Keep simulated terminal actions confined to this disposable repository.
function terminal(command, confirmation) {
  assert.equal(cwd, repo);
  return execFileSync(
    "script",
    [
      "-qec",
      '"$PRIOZAR_TEST_NODE" "$PRIOZAR_TEST_BIN" memory ' +
        command +
        " --author Fixture",
      "/dev/null",
    ],
    { cwd, env, input: confirmation + "\n", encoding: "utf8", timeout: 10000 },
  );
}
const git = (...args) =>
  execFileSync("git", args, { cwd, env, encoding: "utf8" });
const cli = (...args) =>
  execFileSync(process.execPath, [bin, ...args], {
    cwd,
    env,
    encoding: "utf8",
  });
const mem = (...args) => cli("memory", ...args);
const list = () => JSON.parse(mem("list", "--json")).items;
const check = async (second) => {
  const client = new Client({
    name: second ? "second" : "first",
    version: "1",
  });
  try {
    await client.connect(
      new StdioClientTransport({
        command: process.execPath,
        args: [bin, "mcp", "--project", cwd],
        env,
        cwd,
      }),
    );
    const call = async (name, args = {}) => {
      const res = await client.callTool({ name, arguments: args });
      assert(!res.isError, res.content[0].text);
      return JSON.parse(res.content[0].text);
    };
    if (!second)
      await call("propose_memory", {
        title: "Pending agent",
        body: "PendingOnly",
        kind: "convention",
        agent: "test",
        session: "test",
      });
    const names = (await client.listTools()).tools.map((t) => t.name);
    for (const name of ["approve_memory", "reject_memory", "add_memory"])
      assert(!names.includes(name));
    const visible = (await call("list_memory")).items;
    assert.equal(visible.length, second ? 2 : 0);
    if (second) {
      assert(visible.every((i) => i.trust === "APPROVED_DATA"));
      assert(visible.some((i) => i.title === "Imported rule"));
      assert.equal(
        (await call("get_memory", { id: "memory.pending-agent" })).trust,
        "UNTRUSTED_DATA",
      );
    }
    const pending = (await call("list_memory", { status: "proposed" })).items;
    assert.equal(pending.length, second ? 0 : 2);
    for (const item of pending)
      assert.equal(
        (await call("get_memory", { id: item.id })).trust,
        "UNTRUSTED_DATA",
      );
    console.log(
      "MCP",
      second ? "clone" : "original",
      visible.length,
      "trusted",
      pending.length,
      "pending",
    );
  } finally {
    await client.close();
  }
};
try {
  execFileSync("git", ["init", "-q", repo], { env });
  cli("init");
  const snapshot = () =>
    execFileSync(process.execPath, [bin, "memory", "list", "--json"], {
      cwd,
      env,
      encoding: "utf8",
    });
  const secret = "ghp_" + "x".repeat(36);
  writeFileSync(repo + "/unsafe.md", secret);
  const refused = spawnSync(
    process.execPath,
    [bin, "memory", "import", "unsafe.md", "--apply"],
    { cwd, env, encoding: "utf8" },
  );
  assert.match(refused.stderr, /secret/i);
  assert(!refused.stderr.includes(secret));
  cli(
    "add",
    "issue",
    "--name",
    "Scope test",
    "--description",
    "Validate allowed paths",
    "--include",
    "src/**",
    "--exclude",
    "src/private/**",
  );
  cli("start", "issue", "issue.scope-test");
  cli("check", "--refresh", "--path", "src/main.ts");
  for (const path of ["src/private/file.ts", "docs/out.md"]) {
    const r = spawnSync(process.execPath, [bin, "check", "--path", path], {
      cwd,
      env,
      encoding: "utf8",
    });
    assert.equal(r.status, 4);
    assert.match(
      r.stdout + r.stderr,
      /explicitly excluded|outside active work scope/,
    );
  }
  writeFileSync(
    repo + "/.priozar/handoff-roles.json",
    JSON.stringify({
      schemaVersion: 1,
      roles: { dev: { kinds: ["convention"] } },
    }),
  );
  writeFileSync(
    repo + "/note.json",
    JSON.stringify({
      kind: "convention",
      title: "Imported rule",
      body: "FixtureMarker",
      approvedBy: "spoof",
      status: "approved",
    }),
  );
  assert.equal(
    JSON.parse(mem("import", "note.json")).proposals[0].status,
    "proposed",
  );
  assert.equal(list().length, 0);
  mem("import", "note.json", "--apply");
  let item = list()[0];
  assert.equal(item.approvedBy, undefined);
  assert.notEqual(
    spawnSync(
      process.execPath,
      [bin, "memory", "approve", item.id, "--author", "test"],
      { cwd, env, input: "approve " + item.id + "\n" },
    ).status,
    0,
  );
  assert.equal(list()[0].status, "proposed");
  await check(false);
  const briefs = () => [
    cli("onboard"),
    cli("handoff", "pack", "--role", "dev"),
  ];
  for (const b of briefs()) assert(!/FixtureMarker|PendingOnly/.test(b));
  console.log(
    "preview, spoofed approval, piped approval, pending exclusion passed",
  );
  assert.match(item.id, /^memory\.import-[a-f0-9]{64}$/);
  terminal("approve " + item.id, "approve " + item.id);
  terminal(
    "reject memory.pending-agent --reason Repeated",
    "reject memory.pending-agent",
  );
  terminal(
    "add --title Baseline --kind learning --body Example",
    "add memory.baseline",
  );
  const states = Object.fromEntries(list().map((i) => [i.id, i.status]));
  assert.deepEqual(states, {
    [item.id]: "approved",
    "memory.pending-agent": "rejected",
    "memory.baseline": "approved",
  });
  // Reproduce the tracked review marker from the prior release.
  writeFileSync(
    repo + "/.priozar/upgrade.json",
    JSON.stringify({
      schemaVersion: 1,
      reviewedVersion: "0.3.10",
      reviewedAt: "2026-12-21T00:00:00.000Z",
    }),
  );
  const before = snapshot();
  const changes = JSON.parse(cli("upgrade", "--json"));
  assert.equal(changes.recorded, "0.3.10");
  assert(changes.steps.some((s) => s.version === "0.3.11"));
  assert.equal(snapshot(), before);
  assert.match(mem("import", "note.json", "--apply"), /Duplicates skipped: 1/);
  git("add", ".priozar");
  git(
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=test@example.invalid",
    "commit",
    "-qm",
    "Fixture",
  );
  git("clone", "-q", "--no-local", repo, clone);
  cwd = clone;
  assert.equal(list().length, 3);
  await check(true);
  for (const b of briefs()) {
    assert(b.includes("FixtureMarker"));
    assert(!b.includes("PendingOnly"));
  }
  cwd = repo;
  mem(
    "propose",
    "--kind",
    "learning",
    "--title",
    "Later",
    "--body",
    "LocalOnly",
    "--agent",
    "test",
    "--session",
    "later",
  );
  cwd = clone;
  assert.equal(list().length, 3);
  cwd = repo;
  git("add", ".priozar/memory");
  git(
    "-c",
    "user.name=Fixture",
    "-c",
    "user.email=test@example.invalid",
    "commit",
    "-qm",
    "Second change",
  );
  cwd = clone;
  git("pull", "-q", "--ff-only");
  assert.equal(list().find((i) => i.title === "Later").status, "proposed");
  console.log(
    "Terminal simulation, Git recovery, scope, onboarding and handoff passed",
  );
} finally {
  rmSync(home, { recursive: true, force: true });
}
