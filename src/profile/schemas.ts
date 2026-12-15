import { z } from "zod";

const text = z.string().trim().min(1);

export const profileCheckSchema = z.discriminatedUnion("kind", [
  z
    .object({ kind: z.literal("dependency"), anyOf: z.array(text).min(1) })
    .strict(),
  z
    .object({ kind: z.literal("branches"), names: z.array(text).min(1) })
    .strict(),
  z.object({ kind: z.literal("manual") }).strict(),
]);

export const profileRuleSchema = z
  .object({
    id: z
      .string()
      .regex(/^[a-z]+(\.[a-z0-9-]+)+$/, "Expected an ID such as stack.auth"),
    level: z.enum(["must", "should", "prefer"]),
    statement: text,
    appliesWhen: z.enum(["always", "mobile", "payments"]),
    check: profileCheckSchema,
  })
  .strict();

const rulesSchema = z.array(profileRuleSchema).superRefine((rules, context) => {
  const seen = new Set<string>();
  rules.forEach((rule, index) => {
    if (seen.has(rule.id)) {
      context.addIssue({
        code: "custom",
        message: `Duplicate rule ID: ${rule.id}`,
        path: [index, "id"],
      });
    }
    seen.add(rule.id);
  });
});

export const profileChangeSchema = z
  .object({ rules: rulesSchema, askFirst: z.array(text) })
  .strict();

export const userProfileSchema = z
  .object({
    schemaVersion: z.literal("1"),
    version: z.number().int().min(1),
    rules: rulesSchema,
    askFirst: z.array(text),
  })
  .strict();

export type ProfileRule = z.infer<typeof profileRuleSchema>;
export type ProfileChange = z.infer<typeof profileChangeSchema>;
export type UserProfile = z.infer<typeof userProfileSchema>;
