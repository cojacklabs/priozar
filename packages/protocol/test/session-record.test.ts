import { describe, expect, it } from "vitest";

import {
  agentHandoffSchema,
  parseSessionRecord,
  secretRules,
  sessionRecordInputSchema,
  sessionRecordSchema,
} from "../src/index.js";

const record = {
  recordVersion: "2",
  id: "record.2026-12-27-claude-checkout",
  project: { id: "project.shop", name: "Shop" },
  session: { id: "session.one", agent: "claude", person: "Ada" },
  objective: "Deliver checkout.",
  done: ["Added the cart total."],
  decisions: [
    {
      statement: "Totals are kept in cents.",
      by: { person: "Ada", agent: "claude" },
      reason: "Floating point loses money.",
    },
  ],
  repositories: [
    {
      name: "shop",
      branch: "work",
      startCommit: "a1b2c3d",
      endCommit: "d4e5f6a",
      pushed: true,
    },
  ],
  environments: [],
  checks: [{ name: "unit tests", status: "passed" }],
  openItems: [],
  doNotChange: [],
  nextStep: "Wire the payment form.",
  status: "proposed",
  createdAt: "2026-12-27T00:00:00.000Z",
  updatedAt: "2026-12-27T00:00:00.000Z",
};

const legacy = {
  protocolVersion: "1",
  id: "handoff.checkout",
  project: { id: "project.shop", name: "Shop" },
  session: { id: "session.one", fromAgent: "claude", toAgent: "codex" },
  activeWork: {
    kind: "task",
    id: "task.checkout",
    name: "Checkout",
    objective: "Deliver checkout.",
  },
  scope: { include: ["src/**"], exclude: [] },
  git: { head: "a1b2c3d", branch: "work" },
  changedFiles: [],
  decisions: [{ id: "decision.cents", statement: "Totals are in cents." }],
  validation: [{ gateId: "test", status: "skipped", summary: "No runner." }],
  risks: ["Refunds are untested."],
  openQuestions: ["Which currency?"],
  nextAction: "Wire the payment form.",
  contextFingerprint: "a".repeat(64),
  createdAt: "2026-12-20T00:00:00.000Z",
};

describe("session records", () => {
  it("needs no receiver or task, so any app can continue any app", () => {
    expect(sessionRecordSchema.parse(record).session.agent).toBe("claude");
    expect(
      sessionRecordSchema.parse({
        ...record,
        session: {
          ...record.session,
          id: "session.two",
          continues: record.id,
        },
      }).session.continues,
    ).toBe(record.id);
  });

  it("still reads a version 1 handoff", () => {
    expect(agentHandoffSchema.parse(legacy).id).toBe(legacy.id);
    const read = parseSessionRecord(legacy);
    expect(read).toMatchObject({
      recordVersion: "2",
      id: "record.checkout",
      session: { agent: "claude" },
      objective: "Deliver checkout.",
      nextStep: "Wire the payment form.",
      status: "proposed",
      checks: [{ name: "test", status: "not_run", summary: "No runner." }],
      openItems: ["Which currency?", "Refunds are untested."],
    });
    expect(read.repositories).toEqual([
      { name: "Shop", branch: "work", startCommit: "a1b2c3d" },
    ]);
  });

  it("lets only a person's confirmation mark work reliable", () => {
    const confirmed = { ...record, status: "confirmed" };
    expect(sessionRecordSchema.safeParse(confirmed).success).toBe(false);
    const confirmation = { person: "Ada", proof: "Checked on beta." };
    expect(
      sessionRecordSchema.safeParse({ ...confirmed, confirmation }).success,
    ).toBe(true);
    expect(
      sessionRecordSchema.safeParse({ ...record, confirmation }).success,
    ).toBe(false);
  });

  it("does not let a session confirm its own work", () => {
    const { createdAt, updatedAt, ...input } = record;
    expect(sessionRecordInputSchema.safeParse(input).success).toBe(true);
    expect(
      sessionRecordInputSchema.safeParse({
        ...input,
        status: "confirmed",
        confirmation: { person: "Ada", proof: "Trust me." },
      }).success,
    ).toBe(false);
  });

  it("refuses a planted key without repeating it", () => {
    const key = `AKIA${"Z".repeat(16)}`;
    expect(secretRules(key)).toEqual(["aws-access-key"]);
    for (const planted of [
      { ...record, nextStep: `Use ${key}` },
      { ...record, done: [`Saved ${key}`] },
    ]) {
      const result = sessionRecordSchema.safeParse(planted);
      expect(result.success).toBe(false);
      expect(JSON.stringify(result.error?.issues)).toContain("aws-access-key");
      expect(JSON.stringify(result.error?.issues)).not.toContain(key);
    }
    expect(() =>
      parseSessionRecord({ ...legacy, nextAction: `Use ${key}` }),
    ).toThrow(/aws-access-key/);
  });

  it("accepts no transcript or other unknown field", () => {
    expect(
      sessionRecordSchema.safeParse({ ...record, transcript: "..." }).success,
    ).toBe(false);
  });
});
