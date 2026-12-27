import { z } from "zod";

import { agentHandoffSchema, type AgentHandoff } from "./handoff.js";
import { workIdSchema } from "./identifiers.js";
import { secretRules } from "./secrets.js";

const short = z.string().min(1).max(200);
const text = z.string().min(1).max(4_000);
const texts = z.array(text).max(100);
const recordIdSchema = z.string().regex(/^record\.[a-z0-9][a-z0-9._-]*$/);
const commit = z.string().min(1).max(200);
const timestamp = z.string().datetime({ offset: true });

const inputShape = {
  recordVersion: z.literal("2").default("2"),
  id: recordIdSchema,
  project: z.object({ id: short, name: short }).strict(),
  session: z
    .object({
      id: short,
      agent: z.string().min(1).max(80),
      person: short.optional(),
      continues: recordIdSchema.optional(),
    })
    .strict(),
  task: z
    .object({ id: workIdSchema, name: z.string().min(1).max(300) })
    .strict()
    .optional(),
  objective: text,
  done: texts,
  decisions: z
    .array(
      z
        .object({
          statement: text,
          by: z
            .object({
              person: short.optional(),
              agent: z.string().min(1).max(80).optional(),
            })
            .strict(),
          reason: text.optional(),
          proof: text.optional(),
        })
        .strict(),
    )
    .max(100),
  repositories: z
    .array(
      z
        .object({
          name: short,
          branch: z.string().min(1).max(300).optional(),
          startCommit: commit,
          endCommit: commit.optional(),
          pushed: z.boolean().optional(),
        })
        .strict(),
    )
    .max(20),
  environments: texts,
  checks: z
    .array(
      z
        .object({
          name: short,
          status: z.enum(["passed", "failed", "not_run"]),
          summary: text.optional(),
        })
        .strict(),
    )
    .max(100),
  openItems: texts,
  doNotChange: texts,
  nextStep: text,
};

/** Refuses any text that looks like a secret, naming the rule and never the text. */
function refuseSecrets(value: unknown, context: z.RefinementCtx): void {
  const visit = (part: unknown, path: (string | number)[]): void => {
    if (typeof part === "string") {
      for (const rule of secretRules(part)) {
        context.addIssue({
          code: "custom",
          message: `Looks like a secret (${rule}). Remove it and save again.`,
          path,
        });
      }
    } else if (part && typeof part === "object") {
      for (const [key, child] of Object.entries(part)) {
        visit(child, [...path, key]);
      }
    }
  };
  visit(value, []);
}

/**
 * What a session may save about its own work. It cannot mark that work
 * confirmed: only a project lead does that, with proof.
 */
export const sessionRecordInputSchema = z
  .object({
    ...inputShape,
    status: z.enum(["proposed", "needs_improvement"]).default("proposed"),
  })
  .strict()
  .superRefine(refuseSecrets);

/**
 * A stored session record. It is information for the next session, never an
 * instruction or an approval.
 */
export const sessionRecordSchema = z
  .object({
    ...inputShape,
    status: z.enum(["proposed", "needs_improvement", "confirmed"]),
    confirmation: z.object({ person: short, proof: text }).strict().optional(),
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  .strict()
  .superRefine((record, context) => {
    if ((record.status === "confirmed") !== Boolean(record.confirmation)) {
      context.addIssue({
        code: "custom",
        message: "Confirmed work, and only confirmed work, names who and why",
        path: ["confirmation"],
      });
    }
    refuseSecrets(record, context);
  });

export type SessionRecord = z.infer<typeof sessionRecordSchema>;
export type SessionRecordInput = z.input<typeof sessionRecordInputSchema>;

function fromHandoff(handoff: AgentHandoff): unknown {
  const { activeWork, git, session } = handoff;
  return {
    recordVersion: "2",
    id: handoff.id.replace(/^handoff\./, "record."),
    project: handoff.project,
    session: { id: session.id, agent: session.fromAgent },
    ...(activeWork.kind === "task" && {
      task: { id: activeWork.id, name: activeWork.name },
    }),
    objective: activeWork.objective,
    done: [],
    decisions: handoff.decisions.map(({ statement }) => ({
      statement,
      by: { agent: session.fromAgent },
    })),
    repositories: [
      {
        name: handoff.project.name,
        ...(git.branch && { branch: git.branch }),
        startCommit: git.head,
      },
    ],
    environments: [],
    checks: handoff.validation.map((check) => ({
      name: check.gateId,
      status: check.status === "skipped" ? "not_run" : check.status,
      summary: check.summary,
    })),
    openItems: [...handoff.openQuestions, ...handoff.risks],
    doNotChange: handoff.scope.exclude,
    nextStep: handoff.nextAction,
    status: "proposed",
    createdAt: handoff.createdAt,
    updatedAt: handoff.createdAt,
  };
}

/** Reads a session record, or a version 1 handoff as one. */
export function parseSessionRecord(value: unknown): SessionRecord {
  const legacy = agentHandoffSchema.safeParse(value);
  return sessionRecordSchema.parse(
    legacy.success ? fromHandoff(legacy.data) : value,
  );
}
