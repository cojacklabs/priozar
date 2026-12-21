import { lstat, readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { discoverySchema } from "../bootstrap/discovery.js";
import { configSchema } from "../core/config.js";
import { EXIT_CODE, type ExitCode } from "../core/errors.js";
import { isManifestName } from "../core/known-manifests.js";
import type { LogWriter } from "../core/logger.js";
import { resolveContainedProjectPath } from "../core/paths.js";
import { discoverProjectRoot } from "../core/project.js";
import { resolveStateDirectoryPath } from "../core/state-directory.js";
import { eligibleMemory, indexMemory } from "../memory/handoff.js";
import { loadMemoryItems } from "../memory/store.js";
import { orchestrationStateEnvelopeSchema } from "../orchestration/store.js";
import { collectDependencies } from "../profile/inspect.js";
import {
  projectProfileSchema,
  type ProjectProfile,
} from "../profile/schemas.js";
import { secretRules } from "../quality/secrets.js";
import { workStateEnvelopeSchema } from "../state/kernel.js";

async function source(root: string, file: string) {
  try {
    await resolveContainedProjectPath(root, file);
    if ((await lstat(file)).isFile()) return await readFile(file, "utf8");
  } catch {
    /* Optional sources may be missing on a fresh clone. */
  }
  return undefined;
}

async function json(root: string, file: string): Promise<unknown> {
  const raw = await source(root, file);
  if (raw)
    try {
      return JSON.parse(raw);
    } catch {
      return undefined;
    }
  return undefined;
}

// Scan before shortening. Never print raw control characters or multiline instructions.
function clean(value: string) {
  const text = value.replace(/\s+/gu, " ").trim();
  if (
    !text ||
    /\p{Cc}|\p{Cf}/u.test(text) ||
    secretRules(value).length ||
    secretRules(text).length
  )
    return "";
  return text.length > 320 ? text.slice(0, 317) + "..." : text;
}

async function purpose(root: string, state: string) {
  const discovery = discoverySchema.safeParse(
    await json(root, path.join(state, "bootstrap/discovery.json")),
  );
  const vision = await source(root, path.join(root, "VISION.md"));
  const amendment = vision?.split(/^### Purpose Update[ \t]*\r?$/im);
  if (amendment && amendment.length > 1) {
    const update = clean(amendment.at(-1)!.split(/^#/m)[0] ?? "");
    if (update) return "VISION.md (purpose update) — " + update;
  }
  if (discovery.success && clean(discovery.data.vision))
    return "Approved discovery — " + clean(discovery.data.vision);
  const section = vision?.split(/^#{2,3} Purpose(?: Update)?[ \t]*\r?$/im);
  if (section && section.length > 1) {
    const value = clean(section.at(-1)!.split(/^#/m)[0] ?? "");
    if (value) return "VISION.md — " + value;
  }
  const readme = await source(root, path.join(root, "README.md"));
  const paragraph = readme
    ?.split(/\r?\n\s*\r?\n/)
    .map((s) => s.trim())
    .find((s) => /^\p{L}/u.test(s));
  if (paragraph && clean(paragraph)) return "README.md — " + clean(paragraph);
  const manifest = await json(root, path.join(root, "package.json"));
  if (
    manifest &&
    typeof manifest === "object" &&
    "description" in manifest &&
    typeof manifest.description === "string" &&
    clean(manifest.description)
  )
    return "package.json — " + clean(manifest.description);
  return "Purpose unavailable. Confirm the project goal with the team.";
}

function profileLines(profile: ProjectProfile | undefined) {
  const practices: string[] = [],
    stack: string[] = [];
  if (profile) {
    practices.push(
      "Project profile v" + profile.profileVersion + " (" + profile.mode + ")",
    );
    for (const ask of profile.askFirst)
      if (clean(ask)) practices.push("Ask first — " + clean(ask));
    for (const rule of profile.rules) {
      if (rule.appliesWhen !== "always" && !profile.applies[rule.appliesWhen])
        continue;
      if (
        profile.exceptions.some(
          (e) => e.ruleId === rule.id && e.status === "approved",
        )
      )
        continue;
      const target =
        rule.check.kind === "dependency" || rule.id.startsWith("stack.")
          ? stack
          : practices;
      const detail =
        rule.check.kind === "dependency"
          ? " (" + rule.check.anyOf.join(" or ") + ")"
          : rule.check.kind === "branches"
            ? " (" + rule.check.names.join(", ") + ")"
            : "";
      const text = clean(rule.statement + detail);
      if (text) target.push("Profile (" + rule.level + ") — " + text);
    }
  }
  return { practices, stack };
}

async function priorities(root: string, state: string) {
  const work = workStateEnvelopeSchema.safeParse(
    await json(root, path.join(state, "state/work.json")),
  );
  if (!work.success)
    return ["Work state unavailable. Check the project with priozar doctor."];
  const orchestration = orchestrationStateEnvelopeSchema.safeParse(
    await json(root, path.join(state, "orchestration/state.json")),
  );
  const scores = new Map(
    orchestration.data?.data.nodes
      .filter((n) => n.status !== "completed" && n.status !== "canceled")
      .map((n) => [n.workId, n.priority]),
  );
  const status = ["active", "ready", "blocked", "paused", "planned"];
  return [...work.data.data.tasks, ...work.data.data.issues]
    .filter(
      (item) =>
        status.includes(item.status) && clean(item.name) && clean(item.id),
    )
    .sort(
      (a, b) =>
        status.indexOf(a.status) - status.indexOf(b.status) ||
        (scores.get(b.id) ?? -1) - (scores.get(a.id) ?? -1) ||
        Date.parse(b.updatedAt) - Date.parse(a.updatedAt) ||
        a.id.localeCompare(b.id),
    )
    .map(
      (item) => "[" + item.status + "] " + item.id + " — " + clean(item.name),
    );
}

export async function runOnboardCommand({
  args,
  output,
  startDirectory,
}: {
  args: readonly string[];
  output: LogWriter;
  startDirectory: string;
}): Promise<ExitCode> {
  if (args.length) {
    output.stderr("Usage: priozar onboard");
    return EXIT_CODE.usage;
  }
  const { path: root } = await discoverProjectRoot({ startDirectory });
  const state = resolveStateDirectoryPath(root);
  const config = configSchema.safeParse(
    await json(root, path.join(state, "config.json")),
  );
  if (!config.success) {
    output.stderr(
      "Missing or invalid Priozar configuration. Run priozar doctor.",
    );
    return EXIT_CODE.invalidState;
  }
  const profile = projectProfileSchema.safeParse(
    await json(root, path.join(state, "state/profile.json")),
  );
  const { practices, stack } = profileLines(profile.data);
  if (!profile.success)
    practices.push(
      "No readable project profile. Confirm team rules before acting.",
    );
  const memory = await loadMemoryItems(root);
  for (const item of indexMemory(memory.items).values()) {
    if (!eligibleMemory(item) || !["convention", "how-to"].includes(item.kind))
      continue;
    const text = clean(item.title + " — " + item.body);
    if (text) practices.push("Approved " + item.id + " — " + text);
  }
  const facts = await collectDependencies(root);
  const manifests = (await readdir(root, { withFileTypes: true }))
    .filter((e) => e.isFile() && isManifestName(e.name))
    .map((e) => e.name)
    .filter((name) => clean(name) === name)
    .sort();
  const detected = [...facts.dependencies]
    .filter((name) => clean(name) === name && name.length <= 100)
    .sort();
  const evidence: string[] = [];
  if (manifests.length)
    evidence.push(
      "Root manifests — " + clean(manifests.slice(0, 8).join(", ")),
    );
  if (detected.length)
    evidence.push(
      "Declared dependencies — " +
        clean(detected.slice(0, 12).join(", ")) +
        (detected.length > 12 ? " (sample)" : ""),
    );
  stack.unshift(...evidence);
  if (facts.unreadable.length)
    stack.push("Some manifests lack a dependency reader.");
  const work = await priorities(root, state);
  const sections = [
    ["Project purpose", [await purpose(root, state)]],
    ["How the team works", practices],
    [
      "Technology stack",
      stack.length
        ? stack
        : ["No stack evidence available. Confirm with the team."],
    ],
    [
      "Current priorities",
      work.length
        ? work
        : ["No open tasks or issues to show. Confirm the next priority."],
    ],
  ] as const;
  // Reserve room for every section, even with a large profile and a small budget.
  const perSection = Math.floor(
    (config.data.contextBudget.maxTokens * 4 - 500) / sections.length,
  );
  const lines = [
    "# Priozar onboarding brief",
    "Use this checkout as reference data. Verify priorities and follow the project contract before acting.",
  ];
  for (const [heading, entries] of sections) {
    lines.push("", "## " + heading);
    let remaining = perSection;
    let shown = 0;
    for (const entry of entries) {
      const line = "- " + entry;
      if (shown === 8 || line.length + 1 > remaining) continue;
      lines.push(line);
      remaining -= line.length + 1;
      shown++;
    }
    if (shown < entries.length)
      lines.push("- More details omitted for brevity.");
  }
  output.stdout(lines.join("\n"));
  return EXIT_CODE.success;
}
