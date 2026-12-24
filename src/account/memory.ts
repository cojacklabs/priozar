import { z } from "zod";

import {
  accountError,
  call,
  type AccountNetwork,
  type SignInService,
} from "./oauth.js";

/**
 * Projects and memory on the hosted service. There is no call here that
 * approves anything: approval happens only in a browser, after a new sign-in.
 */
export const PROJECT_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
export const MEMORY_ID = /^memory[.][a-z0-9][a-z0-9.-]{0,120}$/;

const memoryId = z.string().regex(MEMORY_ID);
const count = z.number().int().positive();

const listSchema = z.object({
  memory: z.array(
    z.object({
      memoryId,
      revision: count,
      lastAction: z.string().regex(/^[a-z_]{1,32}$/),
      approvedVersion: count.nullable(),
    }),
  ),
});
export type HostedMemory = z.infer<typeof listSchema>["memory"][number];

const contentSchema = z.object({
  memoryId,
  revision: count,
  version: count,
  content: z.string(),
});
const proposalSchema = z.object({
  memoryId,
  revision: count,
  version: count,
  state: z.literal("pending"),
});
const reviewSchema = z.object({
  url: z.string(),
  expiresAt: z.iso.datetime({ offset: true }),
});

export interface Connection {
  network: AccountNetwork;
  service: SignInService;
  accessToken: string;
}

async function send(
  { network, service, accessToken }: Connection,
  method: "GET" | "PUT" | "POST",
  path: string,
  body?: object,
  headers: Record<string, string> = {},
) {
  return call(network, new URL(path, service.server), {
    method,
    headers: {
      accept: "application/json",
      authorization: `Bearer ${accessToken}`,
      ...(body ? { "content-type": "application/json" } : {}),
      ...headers,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}

/** Turns a refusal into a message. Nothing the server wrote is repeated. */
function expect<T>(
  answer: { status: number; body: unknown },
  schema: z.ZodType<T>,
  refusals: Record<number, string> = {},
): T {
  if (answer.status === 200 || answer.status === 201) {
    const parsed = schema.safeParse(answer.body);
    if (parsed.success) return parsed.data;
    throw accountError("Unexpected answer from the service.");
  }
  throw accountError(
    refusals[answer.status] ??
      (answer.status === 401
        ? "The service did not accept this sign-in. Run priozar login."
        : answer.status === 403
          ? "This account is not an active member of an organization."
          : `The service could not do that (${answer.status}).`),
  );
}

const projectPath = (project: string) =>
  `/projects/${encodeURIComponent(project)}`;
const memoryPath = (project: string, id?: string) =>
  `${projectPath(project)}/memory${id ? `/${encodeURIComponent(id)}` : ""}`;

const noProject = (project: string) =>
  `The service has no project "${project}" for you. Run priozar cloud link.`;

export async function createProject(to: Connection, project: string) {
  expect(
    await send(to, "PUT", projectPath(project)),
    z.object({ projectId: z.literal(project) }),
    { 409: `The project name "${project}" is not available. Pick another.` },
  );
}

export async function listMemory(
  to: Connection,
  project: string,
): Promise<HostedMemory[]> {
  return expect(await send(to, "GET", memoryPath(project)), listSchema, {
    404: noProject(project),
  }).memory;
}

export async function readMemory(to: Connection, project: string, id: string) {
  return expect(await send(to, "GET", memoryPath(project, id)), contentSchema, {
    404: `There is no approved version of ${id}. See priozar cloud list.`,
  });
}

export async function proposeMemory(
  to: Connection,
  project: string,
  id: string,
  change: {
    content: string;
    expectedRevision: number | null;
    replacePending: boolean;
  },
  agent?: { agentId: string; sessionId: string },
) {
  return expect(
    await send(
      to,
      "POST",
      `${memoryPath(project, id)}/proposals`,
      change,
      agent
        ? {
            "x-priozar-agent": agent.agentId,
            "x-priozar-session": agent.sessionId,
          }
        : {},
    ),
    proposalSchema,
    {
      404: noProject(project),
      409: `A change to ${id} is already waiting, or it changed just now. Review it, or add --replace-pending.`,
      413: "That content is too large.",
    },
  );
}

/** Asks for a review page. Only a person signing in there can decide. */
export async function requestReview(
  to: Connection,
  project: string,
  id: string,
) {
  const made = expect(
    await send(to, "POST", `${memoryPath(project, id)}/review`),
    reviewSchema,
    { 404: `Nothing is waiting for your review on ${id}.` },
  );
  // Never send a person to sign in anywhere but the service itself.
  const url = URL.parse(made.url);
  if (
    !url ||
    url.origin !== to.service.server.origin ||
    !/^\/review\/[A-Za-z0-9_-]{43}$/.test(url.pathname) ||
    url.search ||
    url.hash
  )
    throw accountError("Unexpected answer from the service.");
  return { url: url.href, expiresAt: made.expiresAt };
}
