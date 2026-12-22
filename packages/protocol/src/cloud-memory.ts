import { z } from "zod";

/** Public interoperability rules. The service authenticates the caller, resolves
 * membership and loads the current row independently of any client payload. */
export const cloudDataPolicy = Object.freeze({
  region: "US",
  defaultOfflineDays: 14,
  primaryDeletionDays: 30,
  additionalBackupDays: 30,
  repositoryMirrorDefault: true,
});

const id = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/);
const scope = { organizationId: id, projectId: id };
const address = {
  ...scope,
  memoryId: z.string().regex(/^memory\.[a-z0-9][a-z0-9.-]{0,120}$/),
};
export const cloudMemoryAddressSchema = z.strictObject(address);
export type CloudMemoryAddress = z.infer<typeof cloudMemoryAddressSchema>;

/** Opaque key handles are service metadata. Never serialize key material. */
export const cloudTenantSchema = z.strictObject({
  organizationId: id,
  region: z.literal(cloudDataPolicy.region),
  keyId: id,
  active: z.boolean(),
});

const grantBase = {
  ...scope,
  subjectId: id,
  permissions: z.array(z.enum(["read", "propose", "review"])),
  expiresAt: z.iso.datetime(),
};
/** Attribution comes from the grant the server issued, never from a request. */
const grantSchema = z.discriminatedUnion("channel", [
  z.strictObject({
    ...grantBase,
    channel: z.literal("agent"),
    agentId: id,
    sessionId: id,
  }),
  z.strictObject({ ...grantBase, channel: z.literal("human-terminal") }),
]);
export type CloudMemoryGrant = z.infer<typeof grantSchema>;

export const cloudMemoryContentSchema = z.strictObject({
  kind: z.enum([
    "learning",
    "convention",
    "how-to",
    "gotcha",
    "decision-summary",
  ]),
  title: z.string().min(1).max(200),
  body: z.string().min(1).max(20_000),
  sensitivity: z.enum(["normal", "personal"]),
  references: z
    .array(
      z.strictObject({
        type: z.enum(["path", "symbol", "decision"]),
        value: z.string().min(1).max(500),
      }),
    )
    .max(100),
});
export type CloudMemoryContent = z.infer<typeof cloudMemoryContentSchema>;

/**
 * The exact text a content digest covers: hash its UTF-8 bytes with SHA-256 and
 * write lowercase hex. Field order is fixed here, so key order in the input does
 * not matter. No Unicode normalization or trimming is applied.
 *
 * The digest identifies plaintext, so it can confirm a guess. Show it only to
 * callers allowed to read that content, and keep it out of logs and sync
 * markers. It is not a checksum of the stored ciphertext.
 */
export function cloudMemoryContentCanonical(content: unknown): string {
  const { kind, title, body, sensitivity, references } =
    cloudMemoryContentSchema.parse(content);
  return JSON.stringify([
    "priozar-memory-content-v1",
    kind,
    title,
    body,
    sensitivity,
    references.map((reference) => [reference.type, reference.value]),
  ]);
}

const revision = z.number().int().positive();
const digest = z.string().regex(/^[a-f0-9]{64}$/);

const versionBase = {
  version: revision,
  contentDigest: digest,
  proposedBy: id,
};
const agentProposal = {
  proposedVia: z.literal("agent"),
  agentId: id,
  sessionId: id,
};
const personProposal = { proposedVia: z.literal("human-terminal") };
const pendingVersionSchema = z.discriminatedUnion("proposedVia", [
  z.strictObject({ ...versionBase, ...agentProposal }),
  z.strictObject({ ...versionBase, ...personProposal }),
]);
const approvedVersionSchema = z.discriminatedUnion("proposedVia", [
  z.strictObject({ ...versionBase, ...agentProposal, reviewedBy: id }),
  z.strictObject({ ...versionBase, ...personProposal, reviewedBy: id }),
]);
export type CloudMemoryPendingVersion = z.infer<typeof pendingVersionSchema>;
export type CloudMemoryApprovedVersion = z.infer<typeof approvedVersionSchema>;

/** What survives a rejection: the reason, never the text or its digest. */
const rejectionSchema = z.strictObject({
  version: revision,
  proposedBy: id,
  reviewedBy: id,
  reason: z.string().trim().min(1).max(1000),
});

/**
 * One memory. `revision` counts every change to this row and is what writes are
 * checked against. `version` numbers the content and is never reused.
 */
export const cloudMemoryHeaderSchema = z.discriminatedUnion("status", [
  z
    .strictObject({
      ...address,
      schemaVersion: z.literal(1),
      status: z.literal("live"),
      revision,
      keyId: id,
      latestVersion: revision,
      approved: approvedVersionSchema.nullable(),
      pending: pendingVersionSchema.nullable(),
      lastRejection: rejectionSchema.nullable(),
    })
    .refine(
      (item) =>
        (item.approved || item.pending || item.lastRejection) !== null &&
        (!item.pending || item.pending.version === item.latestVersion) &&
        (!item.approved || item.approved.version <= item.latestVersion) &&
        (!item.approved ||
          !item.pending ||
          item.approved.version < item.pending.version),
      "Inconsistent memory versions",
    ),
  // No content, key handle or author survives in the synchronization marker.
  z.strictObject({
    ...address,
    schemaVersion: z.literal(1),
    status: z.literal("deleted"),
    revision,
  }),
]);
export type CloudMemoryHeader = z.infer<typeof cloudMemoryHeaderSchema>;
type LiveHeader = Extract<CloudMemoryHeader, { status: "live" }>;

const change = { ...address, expectedRevision: revision };
const reviewChange = { ...change, expectedDigest: digest };
export const cloudMemoryActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ ...address, action: z.literal("read") }),
  z.strictObject({ ...address, action: z.literal("read-pending") }),
  // A null revision states that the caller expects no such memory yet.
  z.strictObject({
    ...address,
    action: z.literal("propose"),
    expectedRevision: revision.nullable(),
  }),
  z.strictObject({ ...change, action: z.literal("revise") }),
  z.strictObject({ ...reviewChange, action: z.literal("approve") }),
  z.strictObject({
    ...reviewChange,
    action: z.literal("reject"),
    reason: z.string().trim().min(1).max(1000),
  }),
  z.strictObject({ ...change, action: z.literal("delete") }),
]);
export type CloudMemoryAction = z.infer<typeof cloudMemoryActionSchema>;

/** A tuple preserves segment boundaries even when IDs contain dots. */
export function cloudMemoryKey(address: CloudMemoryAddress): string {
  const { organizationId, projectId, memoryId } =
    cloudMemoryAddressSchema.parse(address);
  return JSON.stringify([organizationId, projectId, memoryId]);
}

type Decision =
  | { allowed: false }
  | {
      allowed: true;
      operation: "read";
      version: CloudMemoryApprovedVersion;
      changePending: boolean;
    }
  | {
      allowed: true;
      operation: "read-pending";
      version: CloudMemoryPendingVersion;
    }
  | {
      allowed: true;
      operation: "insert" | "propose" | "delete";
      next: CloudMemoryHeader;
    }
  | {
      allowed: true;
      operation: "revise" | "reject";
      next: CloudMemoryHeader;
      /** Content version whose stored text must be erased. */
      erase: number;
    }
  | {
      allowed: true;
      operation: "approve";
      next: CloudMemoryHeader;
      /** Replaced version, kept until the memory is deleted. */
      retain: CloudMemoryApprovedVersion | null;
    };

/**
 * Reference policy for project-scoped memory. Use an authoritative clock and a
 * fresh grant. Only null means a confirmed absent row. `contentDigest` is the
 * server's own hash of the content it received, never a value the caller sent.
 * Apply a write atomically, including any erase or retain, and only while the
 * row still has the revision it was decided from.
 */
export function decideCloudMemory(input: {
  tenant: unknown;
  grant: unknown;
  current: unknown;
  request: unknown;
  nowMs: number;
  contentDigest?: unknown;
}): Decision {
  const denied = { allowed: false } as const;
  const tenant = cloudTenantSchema.safeParse(input.tenant).data;
  const grant = grantSchema.safeParse(input.grant).data;
  const request = cloudMemoryActionSchema.safeParse(input.request).data;
  if (
    !tenant?.active ||
    !grant ||
    !request ||
    !Number.isSafeInteger(input.nowMs) ||
    input.nowMs < 0 ||
    !(Date.parse(grant.expiresAt) > input.nowMs) ||
    tenant.organizationId !== grant.organizationId ||
    request.organizationId !== grant.organizationId ||
    request.projectId !== grant.projectId
  )
    return denied;

  const { organizationId, projectId, memoryId } = request;
  const can = (permission: "read" | "propose" | "review") =>
    grant.permissions.includes(permission);
  const reviewer = grant.channel === "human-terminal" && can("review");
  const proposal = (version: number): CloudMemoryPendingVersion | undefined => {
    const contentDigest = digest.safeParse(input.contentDigest).data;
    if (!contentDigest || !Number.isSafeInteger(version)) return undefined;
    const base = { version, contentDigest, proposedBy: grant.subjectId };
    return grant.channel === "agent"
      ? {
          ...base,
          proposedVia: "agent",
          agentId: grant.agentId,
          sessionId: grant.sessionId,
        }
      : { ...base, proposedVia: "human-terminal" };
  };

  if (request.action === "propose" && request.expectedRevision === null) {
    const pending = proposal(1);
    if (input.current !== null || !can("propose") || !pending) return denied;
    return {
      allowed: true,
      operation: "insert",
      next: {
        schemaVersion: 1,
        organizationId,
        projectId,
        memoryId,
        status: "live",
        revision: 1,
        keyId: tenant.keyId,
        latestVersion: 1,
        approved: null,
        pending,
        lastRejection: null,
      },
    };
  }

  const item = cloudMemoryHeaderSchema.safeParse(input.current).data;
  if (
    !item ||
    item.status === "deleted" ||
    item.organizationId !== organizationId ||
    item.projectId !== projectId ||
    item.memoryId !== memoryId ||
    item.keyId !== tenant.keyId
  )
    return denied;

  if (request.action === "read")
    return item.approved && can("read")
      ? {
          allowed: true,
          operation: "read",
          version: item.approved,
          changePending: item.pending !== null,
        }
      : denied;
  if (request.action === "read-pending")
    return item.pending && reviewer
      ? { allowed: true, operation: "read-pending", version: item.pending }
      : denied;

  if (
    request.expectedRevision !== item.revision ||
    !Number.isSafeInteger(item.revision + 1)
  )
    return denied;
  const changed = (fields: Partial<LiveHeader>): LiveHeader => ({
    ...item,
    ...fields,
    revision: item.revision + 1,
  });

  if (request.action === "delete")
    return reviewer
      ? {
          allowed: true,
          operation: "delete",
          next: {
            schemaVersion: 1,
            organizationId,
            projectId,
            memoryId,
            status: "deleted",
            revision: item.revision + 1,
          },
        }
      : denied;

  if (request.action === "propose" || request.action === "revise") {
    const pending = proposal(item.latestVersion + 1);
    if (
      !can("propose") ||
      !pending ||
      pending.contentDigest === item.approved?.contentDigest
    )
      return denied;
    const next = changed({ latestVersion: pending.version, pending });
    if (request.action === "propose")
      return item.pending
        ? denied
        : { allowed: true, operation: "propose", next };
    // Only whoever proposed a change may replace it.
    const old = item.pending;
    if (
      !old ||
      old.proposedBy !== grant.subjectId ||
      old.proposedVia !== grant.channel ||
      (old.proposedVia === "agent" &&
        grant.channel === "agent" &&
        old.agentId !== grant.agentId)
    )
      return denied;
    return { allowed: true, operation: "revise", next, erase: old.version };
  }

  const pending = item.pending;
  if (!reviewer || !pending || pending.contentDigest !== request.expectedDigest)
    return denied;
  if (request.action === "approve")
    return {
      allowed: true,
      operation: "approve",
      next: changed({
        pending: null,
        approved: { ...pending, reviewedBy: grant.subjectId },
      }),
      retain: item.approved,
    };
  return {
    allowed: true,
    operation: "reject",
    next: changed({
      pending: null,
      lastRejection: {
        version: pending.version,
        proposedBy: pending.proposedBy,
        reviewedBy: grant.subjectId,
        reason: request.reason,
      },
    }),
    erase: pending.version,
  };
}

/** UTC elapsed days. Both deadlines are bounded by the original request,
 * so retries cannot start a new retention window. */
export function cloudDeletionDeadlines(requestedAt: string) {
  const start = Date.parse(z.iso.datetime().parse(requestedAt));
  const day = 86_400_000;
  const primary = start + cloudDataPolicy.primaryDeletionDays * day;
  return {
    primaryBy: new Date(primary).toISOString(),
    backupsBy: new Date(
      primary + cloudDataPolicy.additionalBackupDays * day,
    ).toISOString(),
  };
}
