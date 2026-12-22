import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";

import { z } from "zod";

import { defineTool, type ToolDefinition } from "./tools.js";

const MAX_OUTPUT = 60_000;
const TIMEOUT_MS = 30_000;

export interface LocalToolOptions {
  /** Directory of the project the tools report on. */
  projectDirectory: string;
  /** Executable and leading arguments. Defaults to the installed `priozar`. */
  command?: readonly [string, ...string[]];
  platform?: NodeJS.Platform;
  env?: NodeJS.ProcessEnv;
}

/**
 * npm installs `priozar.cmd` on Windows, which cannot be run without a shell.
 * The script behind it can, so find that next to the shim on PATH.
 */
function installedCli(options: LocalToolOptions): [string, ...string[]] {
  if ((options.platform ?? process.platform) !== "win32") return ["priozar"];
  const env = options.env ?? process.env;
  for (const directory of (env.PATH ?? env.Path ?? "").split(path.delimiter)) {
    const script = path.join(
      directory,
      "node_modules/@cojacklabs/priozar/bin/priozar.js",
    );
    if (directory && existsSync(script)) return [process.execPath, script];
  }
  return ["priozar"];
}

function truncate(text: string): string {
  return text.length > MAX_OUTPUT
    ? `${text.slice(0, MAX_OUTPUT)}\n[output truncated]`
    : text;
}

/** Runs one fixed CLI command. There is no shell, so nothing is interpolated. */
function runCli(
  options: LocalToolOptions,
  args: readonly string[],
): Promise<string> {
  const [executable, ...leading] = options.command ?? installedCli(options);
  return new Promise((resolve, reject) => {
    execFile(
      executable,
      [...leading, ...args],
      {
        cwd: options.projectDirectory,
        env: { ...process.env, PRIOZAR_NO_AGENT: "1", NO_COLOR: "1" },
        timeout: TIMEOUT_MS,
        maxBuffer: 1024 * 1024,
      },
      (error, stdout, stderr) => {
        const output = [stdout, stderr]
          .map((part) => part.trim())
          .filter(Boolean)
          .join("\n");
        if (!error) return resolve(truncate(output));
        // A numeric code means the CLI ran and reported a result, such as a
        // failed guardrail. That is an answer, not a broken tool.
        if (typeof error.code === "number") {
          return resolve(truncate(`${output}\n(exit code ${error.code})`));
        }
        reject(
          new Error(
            error.code === "ENOENT"
              ? "The priozar CLI was not found. Install it with: npm install -g @cojacklabs/priozar, or put a standalone download on your PATH."
              : "The priozar command did not finish.",
          ),
        );
      },
    );
  });
}

/**
 * Reads the context packet that `priozar context` last wrote. The command
 * itself is not run because it writes files, and these tools are read-only.
 */
async function currentContext(projectDirectory: string): Promise<string> {
  const root = await realpath(projectDirectory);
  for (const state of [".priozar", ".autoforge"]) {
    const file = path.join(root, state, "context", "current.md");
    let resolved: string;
    try {
      resolved = await realpath(file);
    } catch {
      continue;
    }
    // A repository must not be able to point this file outside itself.
    const relative = path.relative(root, resolved);
    if (relative.startsWith("..") || path.isAbsolute(relative)) {
      throw new Error("The context file resolves outside the project.");
    }
    if ((await stat(resolved)).size > 4 * MAX_OUTPUT) {
      throw new Error("The context file is too large to return.");
    }
    return truncate(await readFile(resolved, "utf8"));
  }
  return "No context packet exists yet. Run `priozar context` in the project to generate one.";
}

function assertProjectPath(value: string): void {
  if (
    path.isAbsolute(value) ||
    value.startsWith("-") ||
    value.split(/[\\/]/).includes("..") ||
    [...value].some((character) => character.charCodeAt(0) < 32)
  ) {
    throw new Error(
      "Give a path relative to the project, without '..', control characters or a leading '-'.",
    );
  }
}

export function createLocalTools(options: LocalToolOptions): ToolDefinition[] {
  return [
    defineTool({
      name: "project_status",
      title: "Project status",
      description:
        "Show the Priozar status of the current project: active work and next commands.",
      inputShape: {},
      run: () => runCli(options, ["status"]),
    }),
    defineTool({
      name: "project_recap",
      title: "Project recap",
      description:
        "Summarize the current project's Priozar work and session state.",
      inputShape: {},
      run: () => runCli(options, ["recap"]),
    }),
    defineTool({
      name: "project_upgrade",
      title: "Project upgrade actions",
      description:
        "List the Priozar upgrade actions that apply to the current project since the version it last reviewed. It only lists them. Ask the user before running a required action.",
      inputShape: {},
      run: () => runCli(options, ["upgrade"]),
    }),
    defineTool({
      name: "project_context",
      title: "Current context packet",
      description:
        "Return the context packet last generated for the active work. It can be out of date if the work changed since.",
      inputShape: {},
      run: () => currentContext(options.projectDirectory),
    }),
    defineTool({
      name: "check_path",
      title: "Check a path against the work scope",
      description:
        "Ask Priozar whether editing one file is inside the active work's scope. Nothing is edited.",
      inputShape: { path: z.string().min(1).max(512) },
      run(args) {
        const value = String(args.path);
        assertProjectPath(value);
        return runCli(options, ["check", "--path", value]);
      },
    }),
  ];
}
