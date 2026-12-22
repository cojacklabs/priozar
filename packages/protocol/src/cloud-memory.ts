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
const revision = z.number().int().positive();
export const cloudMemoryAddressSchema = z.strictObject(address);
export type CloudMemoryAddress = z.infer<typeof cloudMemoryAddressSchema>;

/** Opaque key handles are service metadata. Never serialize key material. */
export const cloudTenantSchema = z.strictObject({
  organizationId: id,
  region: z.literal(cloudDataPolicy.region),
  keyId: id,
  active: z.boolean(),
});

const grantSchema = z.strictObject({
  ...scope,
  subjectId: id,
  channel: z.enum(["agent", "human-terminal"]),
  permissions: z.array(z.enum(["read", "propose", "review"])),
  expiresAt: z.iso.datetime(),
});
export type CloudMemoryGrant = z.infer<typeof grantSchema>;

const row = {
  ...address,
  schemaVersion: z.literal(1),
  revision,
  keyId: id,
  proposedBy: id,
  source: z.enum(["person", "ai", "import"]),
};
export const cloudMemoryHeaderSchema = z.discriminatedUnion("status", [
  z.strictObject({ ...row, status: z.literal("proposed") }),
  z.strictObject({ ...row, status: z.literal("approved"), reviewedBy: id }),
  z.strictObject({
    ...row,
    status: z.literal("rejected"),
    reviewedBy: id,
    reason: z.string().trim().min(1).max(1000),
  }),
  // No payload, key handle or author survives in the synchronization marker.
  z.strictObject({
    ...address,
    schemaVersion: z.literal(1),
    revision,
    status: z.literal("deleted"),
  }),
]);
export type CloudMemoryHeader = z.infer<typeof cloudMemoryHeaderSchema>;

export const cloudMemoryActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ ...address, action: z.literal("read") }),
  z.strictObject({ ...address, action: z.literal("propose") }),
  z.strictObject({
    ...address,
    action: z.literal("approve"),
    expectedRevision: revision,
  }),
  z.strictObject({
    ...address,
    action: z.literal("reject"),
    expectedRevision: revision,
    reason: z.string().trim().min(1).max(1000),
  }),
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
  | { allowed: true; operation: "read" }
  | { allowed: true; operation: "insert" | "review"; next: CloudMemoryHeader };

/** Reference policy for project-scoped metadata only. Use an authoritative
 * clock and a fresh grant. Only null means a confirmed absent row. Persist
 * changes atomically with the same identity and revision checks. */
export function decideCloudMemory(input: {
  tenant: unknown;
  grant: unknown;
  current: unknown;
  request: unknown;
  nowMs: number;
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
  if (request.action === "propose") {
    if (input.current !== null || !grant.permissions.includes("propose"))
      return denied;
    return {
      allowed: true,
      operation: "insert",
      next: {
        schemaVersion: 1,
        organizationId,
        projectId,
        memoryId,
        keyId: tenant.keyId,
        revision: 1,
        status: "proposed",
        proposedBy: grant.subjectId,
        source: grant.channel === "agent" ? "ai" : "person",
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
  if (request.action === "read") {
    return item.status === "approved" && grant.permissions.includes("read")
      ? { allowed: true, operation: "read" }
      : denied;
  }
  if (
    grant.channel !== "human-terminal" ||
    !grant.permissions.includes("review") ||
    item.status !== "proposed" ||
    item.revision !== request.expectedRevision ||
    item.revision === Number.MAX_SAFE_INTEGER
  )
    return denied;
  const reviewed = {
    ...item,
    revision: item.revision + 1,
    reviewedBy: grant.subjectId,
  };
  return {
    allowed: true,
    operation: "review",
    next:
      request.action === "approve"
        ? { ...reviewed, status: "approved" }
        : { ...reviewed, status: "rejected", reason: request.reason },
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
