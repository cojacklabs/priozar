import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  cloudDataPolicy,
  cloudDeletionDeadlines,
  cloudMemoryContentCanonical,
  cloudMemoryHeaderSchema,
  cloudMemoryKey,
  decideCloudMemory,
} from "../src/index.js";

const scope = { organizationId: "org.a", projectId: "project.one" };
const address = { ...scope, memoryId: "memory.one" };
const tenant = {
  organizationId: scope.organizationId,
  keyId: "key.a",
  region: "US",
  active: true,
};
const grant = {
  ...scope,
  subjectId: "account.a",
  channel: "agent",
  agentId: "agent.a",
  sessionId: "session.1",
  permissions: ["read", "propose", "review"],
  expiresAt: "2027-01-01T00:00:00Z",
};
const human = {
  ...scope,
  subjectId: "person.b",
  channel: "human-terminal",
  permissions: ["read", "propose", "review"],
  expiresAt: grant.expiresAt,
};
const first = "a".repeat(64);
const second = "b".repeat(64);
const third = "c".repeat(64);
const byAgent = {
  proposedBy: "account.a",
  proposedVia: "agent",
  agentId: "agent.a",
  sessionId: "session.1",
};
const pendingOne = { version: 1, contentDigest: first, ...byAgent };
const base = { tenant, nowMs: Date.parse("2026-12-21T00:00:00Z") };
const denied = { allowed: false };

type Input = Parameters<typeof decideCloudMemory>[0];
const decide = (
  request: object,
  current: unknown,
  who: object = grant,
  contentDigest?: unknown,
  extra: Partial<Input> = {},
) =>
  decideCloudMemory({
    ...base,
    grant: who,
    current,
    request: { ...address, ...request },
    contentDigest,
    ...extra,
  });
const next = (decision: ReturnType<typeof decideCloudMemory>) => {
  if (!decision.allowed || !("next" in decision)) throw Error("Expected write");
  return decision.next;
};

const insert = { action: "propose", expectedRevision: null };
const proposed = next(decide(insert, null, grant, first));
const approveFirst = {
  action: "approve",
  expectedRevision: 1,
  expectedDigest: first,
};
const approved = next(decide(approveFirst, proposed, human));
const changing = next(
  decide({ action: "propose", expectedRevision: 2 }, approved, grant, second),
);

describe("cloud memory boundary", () => {
  it("creates only a proposal, then permits reads after a person approves", () => {
    expect(proposed).toMatchObject({
      revision: 1,
      approved: null,
      pending: pendingOne,
    });
    expect(decide({ action: "read" }, proposed)).toEqual(denied);
    expect(decide(approveFirst, proposed, human)).toMatchObject({
      operation: "approve",
      retain: null,
    });
    expect(decide({ action: "read" }, approved)).toEqual({
      allowed: true,
      operation: "read",
      version: { ...pendingOne, reviewedBy: "person.b" },
      changePending: false,
    });
  });

  it("keeps the approved version readable while one change waits", () => {
    expect(decide({ action: "read" }, changing)).toMatchObject({
      version: { version: 1, contentDigest: first },
      changePending: true,
    });
    expect(decide({ action: "read-pending" }, changing, human)).toMatchObject({
      version: { version: 2, contentDigest: second },
    });
    expect(decide({ action: "read-pending" }, changing)).toEqual(denied);
    expect(
      decide(
        { action: "propose", expectedRevision: 3 },
        changing,
        human,
        third,
      ),
    ).toEqual(denied);
  });

  it("swaps versions on approval and hands the old one back to keep", () => {
    const result = decide(
      { action: "approve", expectedRevision: 3, expectedDigest: second },
      changing,
      human,
    );
    expect(result).toMatchObject({
      operation: "approve",
      retain: { version: 1, contentDigest: first },
      next: { approved: { version: 2 }, pending: null, revision: 4 },
    });
  });

  it("keeps only the reason when a change is rejected", () => {
    const result = decide(
      {
        action: "reject",
        expectedRevision: 3,
        expectedDigest: second,
        reason: "  wrong project  ",
      },
      changing,
      human,
    );
    expect(result).toMatchObject({ operation: "reject", erase: 2 });
    const after = next(result);
    expect(after).toMatchObject({
      approved: { contentDigest: first },
      pending: null,
      latestVersion: 2,
      lastRejection: { version: 2, reason: "wrong project" },
    });
    expect(JSON.stringify(after)).not.toContain(second);
    // A rejected version number is not used again.
    expect(
      next(
        decide({ action: "propose", expectedRevision: 4 }, after, grant, third),
      ),
    ).toMatchObject({ pending: { version: 3 } });
  });

  it("lets only the proposer replace a waiting change", () => {
    const revise = { action: "revise", expectedRevision: 3 };
    const resumed = { ...grant, sessionId: "session.2" };
    expect(decide(revise, changing, resumed, third)).toMatchObject({
      operation: "revise",
      erase: 2,
      next: { pending: { version: 3, sessionId: "session.2" } },
    });
    for (const other of [
      human,
      { ...grant, agentId: "agent.z" },
      { ...grant, subjectId: "account.z" },
    ])
      expect(decide(revise, changing, other, third)).toEqual(denied);
  });

  it("denies a review of stale, replayed or swapped content", () => {
    const review = {
      action: "approve",
      expectedRevision: 3,
      expectedDigest: second,
    };
    expect(
      decide({ ...review, expectedDigest: third }, changing, human),
    ).toEqual(denied);
    expect(decide({ ...review, expectedRevision: 2 }, changing, human)).toEqual(
      denied,
    );
    const done = next(decide(review, changing, human));
    expect(decide(review, done, human)).toEqual(denied);
    // The content changed after the reviewer looked at it.
    const revised = next(
      decide({ action: "revise", expectedRevision: 3 }, changing, grant, third),
    );
    expect(decide(review, revised, human)).toEqual(denied);
  });

  it("requires a server digest that differs from the approved content", () => {
    for (const value of [undefined, "", "A".repeat(64), "a".repeat(63), 7])
      expect(decide(insert, null, grant, value)).toEqual(denied);
    expect(
      decide(
        { action: "propose", expectedRevision: 2 },
        approved,
        grant,
        first,
      ),
    ).toEqual(denied);
  });

  it("fences a deleted memory and leaves nothing but a marker", () => {
    const remove = { action: "delete", expectedRevision: 3 };
    expect(decide(remove, changing)).toEqual(denied);
    const gone = next(decide(remove, changing, human));
    expect(gone).toEqual({
      ...address,
      schemaVersion: 1,
      status: "deleted",
      revision: 4,
    });
    for (const request of [
      insert,
      { action: "propose", expectedRevision: 4 },
      { action: "read" },
    ])
      expect(decide(request, gone, human, third)).toEqual(denied);
  });

  it("never takes authority, attribution or a digest from the request", () => {
    for (const field of [
      { contentDigest: first },
      { proposedBy: "person.b" },
      { agentId: "agent.z" },
      { channel: "human-terminal" },
      { approved: true },
    ])
      expect(decide({ ...insert, ...field }, null, grant, first)).toEqual(
        denied,
      );
  });

  it("fails closed on review by an agent, bad grants and bad state", () => {
    expect(decide(approveFirst, proposed, grant)).toEqual(denied);
    for (const bad of [
      { ...grant, agentId: undefined },
      { ...grant, sessionId: undefined },
      { ...human, agentId: "agent.a" },
      { ...grant, permissions: [] },
      { ...grant, expiresAt: "2026-01-01T00:00:00Z" },
    ])
      expect(decide(insert, null, bad, first)).toEqual(denied);
    for (const current of [undefined, {}, { ...approved, latestVersion: 0 }])
      expect(decide({ action: "read" }, current)).toEqual(denied);
    expect(
      cloudMemoryHeaderSchema.safeParse({
        ...changing,
        latestVersion: 9,
      }).success,
    ).toBe(false);
    expect(
      decide({ action: "read" }, { ...approved, keyId: "key.other" }),
    ).toEqual(denied);
    expect(
      decide({ action: "read" }, approved, grant, undefined, {
        tenant: { ...tenant, active: false },
      }),
    ).toEqual(denied);
  });

  it("refuses to run a counter past a safe integer", () => {
    const max = Number.MAX_SAFE_INTEGER;
    expect(
      decide(
        { action: "delete", expectedRevision: max },
        { ...approved, revision: max },
        human,
      ),
    ).toEqual(denied);
    expect(
      decide(
        { action: "propose", expectedRevision: 2 },
        { ...approved, latestVersion: max },
        grant,
        second,
      ),
    ).toEqual(denied);
  });

  it.each([{ organizationId: "org.b" }, { projectId: "project.two" }])(
    "checks scope at every boundary %o",
    (other) => {
      for (const [request, current, who] of [
        [{ action: "read" }, approved, grant],
        [insert, null, grant],
        [approveFirst, proposed, human],
      ] as const) {
        expect(decide({ ...request, ...other }, current, who, first)).toEqual(
          denied,
        );
        expect(decide(request, current, { ...who, ...other }, first)).toEqual(
          denied,
        );
        if (current)
          expect(decide(request, { ...current, ...other }, who, first)).toEqual(
            denied,
          );
      }
    },
  );

  it("hashes one fixed encoding of the content", () => {
    const content = {
      kind: "gotcha",
      title: "Title",
      body: "Body",
      sensitivity: "normal",
      references: [{ type: "path", value: "src/a.ts" }],
    };
    const canonical = cloudMemoryContentCanonical(content);
    expect(canonical).toBe(
      '["priozar-memory-content-v1","gotcha","Title","Body","normal",[["path","src/a.ts"]]]',
    );
    expect(
      cloudMemoryContentCanonical(
        Object.fromEntries(Object.entries(content).reverse()),
      ),
    ).toBe(canonical);
    expect(
      createHash("sha256").update(canonical, "utf8").digest("hex"),
    ).toMatch(/^[a-f0-9]{64}$/);
    expect(() =>
      cloudMemoryContentCanonical({ ...content, extra: 1 }),
    ).toThrow();
  });

  it("keeps cache keys distinct across tenants, projects and delimiter boundaries", () => {
    const other = {
      ...address,
      organizationId: "org",
      projectId: "a.project.one",
    };
    expect(
      new Set(
        [
          address,
          other,
          { ...address, organizationId: "org.b" },
          { ...address, projectId: "project.two" },
        ].map(cloudMemoryKey),
      ).size,
    ).toBe(4);
  });
  it("bounds deletion windows across leap day and preserves local defaults", () => {
    expect(cloudDeletionDeadlines("2028-02-01T00:00:00Z")).toEqual({
      primaryBy: "2028-03-02T00:00:00.000Z",
      backupsBy: "2028-04-01T00:00:00.000Z",
    });
    expect(() => cloudDeletionDeadlines("not-a-date")).toThrow();
    expect(cloudDataPolicy).toMatchObject({
      region: "US",
      defaultOfflineDays: 14,
      repositoryMirrorDefault: true,
    });
  });
});
