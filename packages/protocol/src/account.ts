import { z } from "zod";

/** Who a signed-in connection belongs to, as the hosted service reports it. */
export const cloudAccountSchema = z.strictObject({
  subjectId: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/),
  organizationId: z.string().regex(/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/),
  // Sent by the service when asked. Printable, because they reach a terminal.
  status: z.literal("active").optional(),
  email: z
    .string()
    .regex(/^[\x21-\x7e]{1,254}$/)
    .optional(),
});
export type CloudAccount = z.infer<typeof cloudAccountSchema>;
