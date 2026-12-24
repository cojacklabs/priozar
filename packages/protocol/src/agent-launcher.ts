import { z } from "zod";

export const PRIOZAR_AGENT_LAUNCH_PROTOCOL_VERSION = 1 as const;
export const PRIOZAR_AGENT_RECURSION_ENV = "PRIOZAR_AGENT_LAUNCHED";

export const agentLauncherInfoSchema = z
  .object({
    name: z.literal("@cojacklabs/priozar-agent"),
    version: z.string().regex(/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/),
    launchProtocolVersion: z.literal(PRIOZAR_AGENT_LAUNCH_PROTOCOL_VERSION),
  })
  .strict();

export type AgentLauncherInfo = z.infer<typeof agentLauncherInfoSchema>;
