import path from "node:path";

import { z } from "zod";

import {
  defineTool,
  type ToolDefinition,
} from "../../packages/mcp/src/tools.js";
import { memoryTools } from "./memory.js";
import { runPriozar, type CliMain } from "./run.js";

// A value starting with "--" would be read by the CLI as an option.
const text = z
  .string()
  .min(1)
  .max(4000)
  .refine((value) => !value.startsWith("--"), 'May not start with "--".');
const list = z.array(text).max(50);
const workKind = z.enum(["task", "issue"]);

const flags = (flag: string, values: unknown): string[] =>
  values === undefined
    ? []
    : (Array.isArray(values) ? values : [values]).flatMap((value) => [
        flag,
        String(value),
      ]);

function insideProject(value: string): string {
  if (path.isAbsolute(value) || value.split(/[\\/]/).includes("..")) {
    throw new Error("The path must be relative and inside the project.");
  }
  return value;
}

/** The tools that run a project. They work only on `projectDirectory`. */
export function createProjectTools(
  projectDirectory: string,
  main: CliMain,
): ToolDefinition[] {
  const run = (...args: string[]) => runPriozar(main, projectDirectory, args);
  return [
    ...memoryTools(run),
    defineTool({
      name: "project_attach",
      title: "Attach this project",
      description:
        "Set up Priozar in the current project. Run once, before the other project tools.",
      inputShape: {},
      writes: true,
      run: () => run("attach", projectDirectory),
    }),
    defineTool({
      name: "add_work",
      title: "Add work",
      description:
        "Add a feature, phase, task or issue. A phase needs featureId; a task needs phaseId; tasks and issues need include globs naming the files they may edit.",
      inputShape: {
        kind: z.enum(["feature", "phase", "task", "issue"]),
        name: text,
        description: text,
        featureId: text.optional(),
        phaseId: text.optional(),
        include: list.optional(),
        exclude: list.optional(),
      },
      writes: true,
      run: (input) =>
        run(
          "add",
          String(input.kind),
          ...flags("--name", input.name),
          ...flags("--description", input.description),
          ...flags("--feature", input.featureId),
          ...flags("--phase", input.phaseId),
          ...flags("--include", input.include),
          ...flags("--exclude", input.exclude),
        ),
    }),
    defineTool({
      name: "project_status",
      title: "Project status",
      description: "Show the active work and what to do next.",
      inputShape: {},
      run: () => run("status"),
    }),
    defineTool({
      name: "start_work",
      title: "Start work",
      description:
        "Start a task or issue before editing project files, then call build_context.",
      inputShape: { kind: workKind, id: text },
      writes: true,
      run: (input) => run("start", String(input.kind), String(input.id)),
    }),
    defineTool({
      name: "pause_work",
      title: "Pause work",
      description: "Pause the active work and close its session.",
      inputShape: { reason: text },
      writes: true,
      run: (input) => run("pause", String(input.reason)),
    }),
    defineTool({
      name: "resume_work",
      title: "Resume work",
      description: "Resume a paused task or issue.",
      inputShape: { kind: workKind, id: text },
      writes: true,
      run: (input) => run("resume", String(input.kind), String(input.id)),
    }),
    defineTool({
      name: "finish_work",
      title: "Finish work",
      description:
        "Complete the active work. First record a decision that names it in relatedWork, or give noDecisionReason.",
      inputShape: { noDecisionReason: text.optional() },
      writes: true,
      run: (input) =>
        run("done", ...flags("--no-decision", input.noDecisionReason)),
    }),
    defineTool({
      name: "check_path",
      title: "Check a path against the work scope",
      description:
        "Ask whether editing one file is inside the active work's scope. Nothing is edited.",
      inputShape: { path: text },
      run: (input) => run("check", "--path", insideProject(String(input.path))),
    }),
    defineTool({
      name: "quality_gate",
      title: "Run the quality gate",
      description:
        "Run the project's configured quality commands (tests, type checks and so on). These are the project's own commands and can take several minutes.",
      inputShape: {},
      writes: true,
      run: () => run("gate", "check"),
    }),
    defineTool({
      name: "record_decision",
      title: "Record a decision",
      description: "Record a decision and why it was made.",
      inputShape: {
        statement: text,
        reasoning: text,
        consequences: list.min(1),
        scope: list.min(1),
        keywords: list.min(1),
        relatedWork: list.optional(),
        supersedes: text.optional(),
        kind: z
          .enum(["architecture", "bugfix", "feature-note", "skip-reason"])
          .optional(),
      },
      writes: true,
      run: (input) =>
        run(
          "decide",
          ...flags("--statement", input.statement),
          ...flags("--reasoning", input.reasoning),
          ...flags("--consequence", input.consequences),
          ...flags("--scope", input.scope),
          ...flags("--keyword", input.keywords),
          ...flags("--work", input.relatedWork),
          ...flags("--supersedes", input.supersedes),
          ...flags("--kind", input.kind),
        ),
    }),
    defineTool({
      name: "project_recap",
      title: "Project recap",
      description: "Summarize the project's work and session state.",
      inputShape: {},
      run: () => run("recap"),
    }),
    defineTool({
      name: "explain_why",
      title: "Explain why",
      description: "Search recorded decisions for why something is as it is.",
      inputShape: { query: text },
      run: (input) => run("why", ...flags("--query", input.query)),
    }),
    defineTool({
      name: "profile_audit",
      title: "Check the profile",
      description:
        "Check this project against the profile it has adopted. Changes nothing.",
      inputShape: {},
      run: () => run("audit"),
    }),
    defineTool({
      name: "propose_profile_exception",
      title: "Propose an exception",
      description:
        "Propose that one profile rule should not apply to this project. It has no effect until the user approves it in a terminal.",
      inputShape: { ruleId: text, reason: text },
      writes: true,
      run: (input) =>
        run(
          "profile",
          "except",
          String(input.ruleId),
          "--reason",
          String(input.reason),
        ),
    }),
    defineTool({
      name: "build_context",
      title: "Build context",
      description:
        "Generate the build packet for the active work and return it. Use it to begin work or hand it over.",
      inputShape: {},
      writes: true,
      run: () => run("context"),
    }),
  ];
}
