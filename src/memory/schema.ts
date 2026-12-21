import { z } from "zod";

/** The item file format this Priozar reads and writes. */
export const MEMORY_SCHEMA_VERSION = 1;

export const MEMORY_KINDS = [
  "learning",
  "convention",
  "how-to",
  "gotcha",
  "decision-summary",
] as const;

export const MEMORY_STATUSES = [
  "proposed",
  "approved",
  "rejected",
  "superseded",
] as const;

/** `person` is reserved: the repository store refuses it until personal storage is decided. */
export const MEMORY_SCOPES = ["project", "organization", "person"] as const;

export const MEMORY_SENSITIVITIES = ["normal", "personal"] as const;

const timestamp = z.string().datetime({ offset: true });

const provenanceSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("import"),
    format: z.enum(["markdown", "text", "json", "assistant"]),
    sourceSha256: z.string().regex(/^[a-f0-9]{64}$/),
    record: z.number().int().positive(),
  }),
  z.object({ type: z.literal("person"), name: z.string().min(1).max(200) }),
  z.object({
    type: z.literal("ai"),
    agent: z.string().min(1).max(100),
    /** An opaque identifier. No transcript or prompt is kept. */
    session: z.string().min(1).max(200),
  }),
]);

const referenceSchema = z.object({
  type: z.enum(["path", "symbol", "decision"]),
  value: z.string().min(1).max(500),
});

/**
 * One memory item. Unknown fields are kept, not rejected, so a newer Priozar can
 * add a field without an older one refusing the file.
 */
export const memoryItemSchema = z
  .object({
    schemaVersion: z.number().int().min(1),
    id: z.string().regex(/^memory\.[a-z0-9][a-z0-9.-]{0,120}$/),
    kind: z.enum(MEMORY_KINDS),
    title: z.string().min(1).max(200),
    body: z.string().min(1).max(20_000),
    scope: z.enum(MEMORY_SCOPES),
    status: z.enum(MEMORY_STATUSES),
    provenance: provenanceSchema,
    editedBy: z.array(z.string().min(1).max(200)).default([]),
    sensitivity: z.enum(MEMORY_SENSITIVITIES).default("normal"),
    references: z.array(referenceSchema).default([]),
    approvedBy: z.string().min(1).max(200).optional(),
    rejectedBy: z.string().min(1).max(200).optional(),
    rejectionReason: z.string().min(1).max(1000).optional(),
    supersededBy: z.string().min(1).max(200).optional(),
    createdAt: timestamp,
    updatedAt: timestamp,
  })
  .loose()
  .superRefine((item, context) => {
    if (item.status === "rejected" && !item.rejectionReason) {
      context.addIssue({
        code: "custom",
        path: ["rejectionReason"],
        message: "A rejected item needs a rejection reason.",
      });
    }
    if (item.status === "superseded" && !item.supersededBy) {
      context.addIssue({
        code: "custom",
        path: ["supersededBy"],
        message: "A superseded item names the item that replaces it.",
      });
    }
  });

export type MemoryItem = z.infer<typeof memoryItemSchema>;

// Legacy files may carry an approved status without a human reviewer.
// Keep them readable by ID without elevating an unattributed AI or imported proposal.
export function isApprovedMemory(item: MemoryItem): boolean {
  return (
    item.status === "approved" &&
    (item.provenance.type === "person"
      ? Boolean(item.provenance.name.trim())
      : Boolean(item.approvedBy?.trim()))
  );
}
