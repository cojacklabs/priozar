import { readFileSync } from "node:fs";

import { describe, expect, it, vi } from "vitest";

import { PRIOZAR_HELP, PRIOZAR_OVERVIEW } from "../apps/core-cli/src/help.js";
import {
  HELP_REGISTRY,
  helpFor,
  wantsHelp,
} from "../apps/core-cli/src/help/index.js";
import { runCli } from "../apps/core-cli/src/router.js";
import { EXIT_CODE } from "../src/core/errors.js";

function run(args: string[]) {
  const stdout: string[] = [];
  const stderr: string[] = [];
  const never = vi.fn(async () => EXIT_CODE.success);
  const commands = new Proxy({}, { get: () => never }) as Parameters<
    typeof runCli
  >[1]["commands"];
  return runCli(args, {
    output: { stdout: (m) => stdout.push(m), stderr: (m) => stderr.push(m) },
    version: "0.0.0-test",
    commands,
  }).then((code) => ({
    code,
    out: stdout.join("\n"),
    err: stderr.join("\n"),
    called: never.mock.calls.length,
  }));
}

/** Commands that still lack a registry entry. Empty: every command has one. */
const PENDING: string[] = [];

/** Flags in a command's source that are not its own switches. */
const IGNORED: Record<string, string[]> = {
  // Arguments passed to git.
  gate: ["--name-only", "--others", "--exclude-standard"],
  // changelog.ts also holds the upgrade command, and passes --tags to git.
  changelog: ["--tags", "--acknowledge", "--from"],
  upgrade: ["--all", "--since", "--tags"],
};

function listedCommands(): string[] {
  const block = PRIOZAR_HELP.split("Commands:\n")[1]?.split("\n\n")[0] ?? "";
  return block.split("\n").map((line) => line.trim().split(/\s+/)[0] ?? "");
}

describe("command help registry", () => {
  it("gives every listed command an entry, or names it as pending", () => {
    const entries = new Set(HELP_REGISTRY.map((command) => command.name));
    const missing = listedCommands().filter((name) => !entries.has(name));
    expect(missing.sort()).toEqual([...PENDING].sort());
  });

  it("lists each registry command in the command list", () => {
    const listed = new Set(listedCommands());
    for (const command of HELP_REGISTRY)
      expect(listed.has(command.name)).toBe(true);
  });

  it("answers --help and -h for every command and subcommand with exit 0", async () => {
    for (const command of HELP_REGISTRY) {
      for (const flag of ["--help", "-h"]) {
        const result = await run([command.name, flag]);
        expect(result.code).toBe(EXIT_CODE.success);
        expect(result.called).toBe(0);
        expect(result.out).toContain(`priozar ${command.name}:`);
        for (const option of command.options ?? []) {
          expect(result.out).toContain(option.flag);
        }
      }
      for (const sub of command.subcommands ?? []) {
        const result = await run([command.name, sub.name, "--help"]);
        expect(result.code).toBe(EXIT_CODE.success);
        expect(result.called).toBe(0);
        expect(result.out).toContain(`priozar ${command.name} ${sub.name}:`);
        for (const option of sub.options ?? []) {
          expect(result.out).toContain(option.flag);
        }
      }
    }
  });

  it("answers `help <command>` with the same text as `<command> --help`", async () => {
    for (const command of HELP_REGISTRY) {
      const viaHelp = await run(["help", command.name]);
      const direct = await run([command.name, "--help"]);
      expect(viaHelp.code).toBe(EXIT_CODE.success);
      expect(viaHelp.out).toBe(direct.out);
      for (const sub of command.subcommands ?? []) {
        expect((await run(["help", command.name, sub.name])).out).toBe(
          (await run([command.name, sub.name, "--help"])).out,
        );
      }
    }
  });

  it("keeps the full command dump available as help --all", async () => {
    const result = await run(["help", "--all"]);
    expect(result.code).toBe(EXIT_CODE.success);
    expect(result.out).toBe(PRIOZAR_HELP);
  });

  it("prints a short grouped overview for plain help", async () => {
    const result = await run(["help"]);
    expect(result.code).toBe(EXIT_CODE.success);
    expect(result.out).toBe(PRIOZAR_OVERVIEW);
    expect(result.out.split("\n").length).toBeLessThan(90);
    for (const command of HELP_REGISTRY) {
      expect(result.out).toMatch(new RegExp(`^  ${command.name}\\s`, "m"));
    }
    expect(result.out).toContain("priozar help --all");
  });

  it("explains an unknown help topic and exits 2", async () => {
    const result = await run(["help", "no-such-command"]);
    expect(result.code).toBe(EXIT_CODE.usage);
    expect(result.err).toContain('No help for "no-such-command"');
  });

  it("puts every usage line of every command in help --all", () => {
    for (const command of HELP_REGISTRY) {
      for (const line of command.usage) expect(PRIOZAR_HELP).toContain(line);
    }
  });

  it("does not read a help switch after -- as a request for help", () => {
    expect(wantsHelp(["--statement", "x", "--", "--help"])).toBe(false);
    expect(wantsHelp(["--help"])).toBe(true);
    expect(wantsHelp(["--bogus", "-h"])).toBe(true);
  });

  it("still runs a command when no help is asked for", async () => {
    const result = await run(["status", "--json"]);
    expect(result.called).toBe(1);
  });

  it("returns nothing for a command with no entry", () => {
    expect(helpFor("no-such-command", [])).toBeUndefined();
  });

  it("covers every switch the command's code reads", () => {
    const sources: Record<string, string[]> = {
      status: ["apps/core-cli/src/status.ts"],
      decide: ["src/commands/decide.ts"],
      strategy: ["src/commands/strategy.ts"],
      memory: ["src/commands/memory.ts"],
      add: ["src/commands/add.ts"],
      done: ["src/commands/done.ts"],
      why: ["src/commands/why.ts"],
      context: ["src/commands/context.ts"],
      check: ["src/commands/check.ts"],
      gate: ["src/commands/gate.ts"],
      audit: ["src/commands/audit.ts"],
      trace: ["src/commands/traceability.ts"],
      evidence: ["src/commands/evidence.ts"],
      attach: ["src/commands/attach.ts"],
      projects: ["src/commands/projects.ts"],
      migrate: ["src/commands/migrate.ts"],
      changelog: ["src/commands/changelog.ts"],
      upgrade: ["src/commands/changelog.ts"],
      tui: ["src/commands/tui.ts"],
      twin: ["src/commands/twin.ts"],
      artifact: ["src/commands/artifact.ts"],
      design: ["src/commands/design.ts"],
      intent: ["src/commands/intent.ts"],
      research: ["src/commands/research.ts"],
      knowledge: ["src/commands/knowledge.ts"],
      planning: ["src/commands/planning.ts"],
      workflow: ["src/commands/workflow.ts"],
      orchestrate: ["src/commands/orchestrate.ts"],
      schemas: ["src/commands/schemas.ts"],
      contract: ["src/commands/contract.ts"],
      bootstrap: ["src/commands/bootstrap.ts"],
      learning: [
        "src/commands/learning-hypothesis.ts",
        "src/commands/learning-experiment.ts",
        "src/commands/learning-evidence.ts",
      ],
    };
    for (const [name, files] of Object.entries(sources)) {
      const command = HELP_REGISTRY.find((entry) => entry.name === name);
      expect(command, name).toBeDefined();
      const documented = new Set<string>([
        ...(command?.options ?? []).map((option) => option.flag),
        ...(command?.subcommands ?? []).flatMap((sub) =>
          (sub.options ?? []).map((option) => option.flag),
        ),
      ]);
      for (const file of files) {
        const source = readFileSync(file, "utf8");
        const used = new Set(
          [...source.matchAll(/"(--[a-z][a-z-]*)"/g)].map(
            (m) => m[1] as string,
          ),
        );
        used.delete("--help");
        // Arguments the command passes to other programs, not Priozar switches.
        for (const flag of IGNORED[name] ?? []) used.delete(flag);
        const undocumented = [...used].filter((flag) => !documented.has(flag));
        expect(undocumented, `${name}: ${file}`).toEqual([]);
      }
    }
  });
});
