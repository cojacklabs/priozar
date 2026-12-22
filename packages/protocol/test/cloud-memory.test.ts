import { describe, expect, it } from "vitest";
import {
  cloudMemoryKey,
  cloudDeletionDeadlines,
  cloudDataPolicy,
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
  subjectId: "agent.a",
  channel: "agent",
  permissions: ["read", "propose", "review"],
  expiresAt: "2027-01-01T00:00:00Z",
};
const human = { ...grant, subjectId: "person.b", channel: "human-terminal" };
const proposed = {
  ...address,
  schemaVersion: 1,
  revision: 1,
  proposedBy: grant.subjectId,
  source: "ai",
  keyId: tenant.keyId,
  status: "proposed",
};
const approved = {
  ...proposed,
  status: "approved",
  reviewedBy: human.subjectId,
  revision: 2,
};
const deleted = {
  ...address,
  schemaVersion: 1,
  revision: 3,
  status: "deleted",
};
const read = {
  tenant,
  grant,
  current: approved,
  request: { ...address, action: "read" },
  nowMs: Date.parse("2026-12-21T00:00:00Z"),
};
const propose = {
  ...read,
  current: null,
  request: { ...address, action: "propose" },
};
const approve = {
  ...read,
  current: proposed,
  grant: human,
  request: { ...address, action: "approve", expectedRevision: 1 },
};
const denied = { allowed: false };

describe("cloud memory boundary", () => {
  it("creates only a proposal, reviews the exact revision and then permits reads", () => {
    expect(decideCloudMemory(propose)).toEqual({
      allowed: true,
      operation: "insert",
      next: proposed,
    });
    expect(decideCloudMemory({ ...read, current: proposed })).toEqual(denied);
    expect(decideCloudMemory(approve)).toEqual({
      allowed: true,
      operation: "review",
      next: approved,
    });
    expect(decideCloudMemory(read)).toEqual({
      allowed: true,
      operation: "read",
    });
  });
  it("rejects with a reason and never promotes a rejected record", () => {
    const input = {
      ...approve,
      request: {
        ...approve.request,
        action: "reject",
        reason: "  wrong project  ",
      },
    };
    const result = decideCloudMemory(input);
    if (!result.allowed || result.operation !== "review")
      throw Error("Expected review");
    expect(result.next).toEqual({
      ...approved,
      status: "rejected",
      reason: "wrong project",
    });
    expect(decideCloudMemory({ ...read, current: result.next })).toEqual(
      denied,
    );
    expect(
      decideCloudMemory({
        ...input,
        request: { ...input.request, reason: " " },
      }),
    ).toEqual(denied);
    expect(decideCloudMemory({ ...input, grant })).toEqual(denied);
  });
  it.each([{ organizationId: "org.b" }, { projectId: "project.two" }])(
    "checks scope at every boundary %o",
    (other) => {
      for (const op of [read, propose, approve]) {
        expect(
          decideCloudMemory({ ...op, request: { ...op.request, ...other } }),
        ).toEqual(denied);
        expect(
          decideCloudMemory({ ...op, grant: { ...op.grant, ...other } }),
        ).toEqual(denied);
        if (op.current)
          expect(
            decideCloudMemory({ ...op, current: { ...op.current, ...other } }),
          ).toEqual(denied);
      }
    },
  );
  it("refuses inactive tenants, foreign keys, mismatched IDs and unsupported data", () => {
    for (const patch of [
      { region: "EU" },
      { active: false },
      { organizationId: "org.b" },
      { keyId: "key.b" },
    ]) {
      expect(
        decideCloudMemory({ ...read, tenant: { ...tenant, ...patch } }),
      ).toEqual(denied);
    }
    for (const patch of [
      { memoryId: "memory.two" },
      { schemaVersion: 2 },
      { reviewedBy: "" },
      { keyId: "key.b" },
      { status: "superseded" },
    ]) {
      expect(
        decideCloudMemory({ ...read, current: { ...approved, ...patch } }),
      ).toEqual(denied);
    }
  });
  it("fails closed on missing authority, expired access or missing permission", () => {
    for (const op of [read, propose, approve]) {
      for (const invalid of [
        null,
        {},
        { ...op.grant, permissions: [] },
        { ...op.grant, channel: "anonymous" },
      ]) {
        expect(decideCloudMemory({ ...op, grant: invalid })).toEqual(denied);
      }
      for (const nowMs of [Date.parse(grant.expiresAt), NaN, Infinity, -1]) {
        expect(decideCloudMemory({ ...op, nowMs })).toEqual(denied);
      }
    }
  });
  it("does not accept authority or approval fields in a request", () => {
    for (const patch of [
      { channel: "human-terminal" },
      { reviewedBy: "bob" },
      { status: "approved" },
      { source: "person" },
      { keyId: "key.a" },
      { scope: "person" },
      { sensitivity: "personal" },
    ]) {
      expect(
        decideCloudMemory({
          ...propose,
          request: { ...propose.request, ...patch },
        }),
      ).toEqual(denied);
    }
    expect(decideCloudMemory({ ...approve, grant })).toEqual(denied);
    expect(
      decideCloudMemory({
        ...approve,
        current: { ...proposed, source: "import" },
        grant,
      }),
    ).toEqual(denied);
  });
  it("rejects stale decisions, review replay and insertion over existing or unknown state", () => {
    for (const current of [
      approved,
      deleted,
      undefined,
      {},
      { ...proposed, revision: 2 },
    ]) {
      expect(decideCloudMemory({ ...approve, current })).toEqual(denied);
      expect(decideCloudMemory({ ...propose, current })).toEqual(denied);
    }
    expect(decideCloudMemory({ ...read, current: deleted })).toEqual(denied);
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
