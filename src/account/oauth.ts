import {
  cloudAccountSchema,
  type CloudAccount,
} from "@cojacklabs/priozar-protocol";
import { z } from "zod";

import { EXIT_CODE, PriozarError } from "../core/errors.js";

/**
 * Standard OAuth for a command-line client: protected resource metadata
 * (RFC 9728), server metadata (RFC 8414), the device grant (RFC 8628) and
 * resource indicators (RFC 8707). Server text is never printed unfiltered, and
 * tokens are never part of an error.
 */
export interface AccountNetwork {
  fetch: typeof fetch;
  sleep(ms: number): Promise<void>;
  now(): number;
}

export const defaultNetwork: AccountNetwork = {
  fetch: (input, init) => globalThis.fetch(input, init),
  sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
  now: Date.now,
};

export function accountError(message: string): PriozarError {
  return new PriozarError("INVALID_STATE", message, {
    exitCode: EXIT_CODE.invalidState,
  });
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Tokens travel only over https, or to this machine for testing. */
export function secureUrl(value: string, what: string): URL {
  const url = URL.parse(value);
  if (
    !url ||
    url.username ||
    url.password ||
    !(
      url.protocol === "https:" ||
      (url.protocol === "http:" && LOCAL_HOSTS.has(url.hostname))
    )
  )
    throw accountError(`${what} must be an https URL.`);
  return url;
}

/** A short reason such as ETIMEDOUT, never text a server wrote. */
function reason(error: unknown): string {
  const code = (error as { cause?: { code?: unknown } } | null)?.cause?.code;
  if (typeof code === "string" && /^[A-Z0-9_]{1,64}$/.test(code))
    return ` (${code})`;
  return (error as Error | null)?.name === "TimeoutError" ? " (timed out)" : "";
}

/**
 * One request. Pass more than one attempt only when sending it twice is safe:
 * never for a refresh token or a change to hosted data.
 */
export async function call(
  network: AccountNetwork,
  url: URL,
  init: RequestInit = {},
  attempts = 1,
): Promise<{ status: number; body: unknown }> {
  let response: Response;
  for (let attempt = 1; ; attempt++) {
    try {
      response = await network.fetch(url, {
        ...init,
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
      });
      break;
    } catch (error) {
      if (attempt >= attempts)
        throw accountError(`Could not reach ${url.host}${reason(error)}.`);
      await network.sleep(attempt * 1000);
    }
  }
  const body: unknown = await response.json().catch(() => null);
  return { status: response.status, body };
}

/** For requests that are safe to send again. */
const ATTEMPTS = 3;
/** Failed checks in a row before waiting for approval is given up. */
const POLL_FAILURES = 6;

const form = (fields: Record<string, string>): RequestInit => ({
  method: "POST",
  headers: { accept: "application/json" },
  body: new URLSearchParams(fields),
});

function read<T>(schema: z.ZodType<T>, body: unknown, host: string): T {
  const parsed = schema.safeParse(body);
  if (!parsed.success) throw accountError(`Unexpected answer from ${host}.`);
  return parsed.data;
}

const printable = z.string().regex(/^[\x20-\x7e]{1,2048}$/);
const resourceSchema = z.object({
  resource: z.string(),
  authorization_servers: z.array(z.string()).min(1),
});
const serverSchema = z.object({
  issuer: z.string(),
  device_authorization_endpoint: z.string(),
  token_endpoint: z.string(),
  revocation_endpoint: z.string().optional(),
});
const deviceSchema = z.object({
  device_code: z.string().min(1),
  user_code: printable,
  verification_uri: printable,
  verification_uri_complete: printable.optional(),
  expires_in: z.number().positive().max(3600),
  interval: z.number().positive().max(60).optional(),
});
const tokenSchema = z.object({
  access_token: z.string().min(1),
  refresh_token: z.string().min(1).max(2048).optional(),
  id_token: z.string().max(16_384).optional(),
});
export type Tokens = z.infer<typeof tokenSchema>;

export interface SignInService {
  server: URL;
  resource: string;
  deviceEndpoint: URL;
  tokenEndpoint: URL;
  revocationEndpoint?: URL;
}

/** Reads where to sign in from the service itself. */
export async function discover(
  network: AccountNetwork,
  serverUrl: string,
): Promise<SignInService> {
  const server = secureUrl(serverUrl, "The server");
  if (server.pathname !== "/" || server.search || server.hash)
    throw accountError("The server must be an origin, without a path.");
  const resource = `${server.origin}/mcp`;
  const about = await call(
    network,
    new URL("/.well-known/oauth-protected-resource/mcp", server),
    {},
    ATTEMPTS,
  );
  const found = read(resourceSchema, about.body, server.host);
  if (found.resource !== resource)
    throw accountError(
      `${server.host} describes a different resource. Check the server URL.`,
    );
  const issuer = secureUrl(
    found.authorization_servers[0]!,
    "The sign-in server",
  );
  const path = issuer.pathname.replace(/\/$/, "");
  const answer = await call(
    network,
    new URL(`/.well-known/oauth-authorization-server${path}`, issuer),
    {},
    ATTEMPTS,
  );
  const metadata = read(serverSchema, answer.body, issuer.host);
  if (metadata.issuer !== found.authorization_servers[0])
    throw accountError(
      `${issuer.host} does not match the expected sign-in server.`,
    );
  return {
    server,
    resource,
    deviceEndpoint: secureUrl(
      metadata.device_authorization_endpoint,
      "The device endpoint",
    ),
    tokenEndpoint: secureUrl(metadata.token_endpoint, "The token endpoint"),
    ...(metadata.revocation_endpoint
      ? {
          revocationEndpoint: secureUrl(
            metadata.revocation_endpoint,
            "The revocation endpoint",
          ),
        }
      : {}),
  };
}

function errorCode(body: unknown): string {
  const code = (body as { error?: unknown } | null)?.error;
  return typeof code === "string" && /^[a-z_]{1,64}$/.test(code)
    ? code
    : "unknown_error";
}

const clientSchema = z.object({
  clientId: z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
});

/** The service names its own public client, so nobody has to type one. */
export async function requestClientId(
  network: AccountNetwork,
  service: SignInService,
): Promise<string> {
  const answer = await call(
    network,
    new URL("/cli", service.server),
    {},
    ATTEMPTS,
  );
  if (answer.status !== 200)
    throw accountError(
      `${service.server.host} does not offer command-line sign-in.`,
    );
  return read(clientSchema, answer.body, service.server.host).clientId;
}

/** Shows a code, then waits until the person approves it in a browser. */
export async function deviceSignIn(
  network: AccountNetwork,
  service: SignInService,
  clientId: string,
  show: (url: string, code: string) => void,
): Promise<Tokens> {
  const host = service.deviceEndpoint.host;
  const started = await call(
    network,
    service.deviceEndpoint,
    form({
      client_id: clientId,
      // email names the account in use or refused. It is not stored.
      scope: "openid email offline_access",
      resource: service.resource,
    }),
    ATTEMPTS,
  );
  if (started.status !== 200)
    throw accountError(`Sign-in was refused: ${errorCode(started.body)}.`);
  const device = read(deviceSchema, started.body, host);
  secureUrl(device.verification_uri, "The verification page");
  const complete = device.verification_uri_complete;
  if (complete) secureUrl(complete, "The verification page");
  if (complete) secureUrl(complete, "The verification page");
  show(complete ?? device.verification_uri, device.user_code);

  const deadline = network.now() + device.expires_in * 1000;
  let interval = device.interval ?? 5;
  let failures = 0;
  while (network.now() < deadline) {
    await network.sleep(interval * 1000);
    // A dropped connection must not throw away a code already approved.
    let answer;
    try {
      answer = await call(
        network,
        service.tokenEndpoint,
        form({
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
          device_code: device.device_code,
          client_id: clientId,
          resource: service.resource,
        }),
      );
      if (answer.status >= 500)
        throw accountError(
          `${service.tokenEndpoint.host} answered ${answer.status}.`,
        );
    } catch (error) {
      if (++failures < POLL_FAILURES) continue;
      throw accountError(
        `${(error as Error).message} Check your network, then run priozar login again.`,
      );
    }
    failures = 0;
    if (answer.status === 200)
      return read(tokenSchema, answer.body, service.tokenEndpoint.host);
    const code = errorCode(answer.body);
    if (code === "authorization_pending") continue;
    if (code === "slow_down") interval += 5;
    else if (code === "access_denied")
      throw accountError("Sign-in was declined.");
    else if (code === "expired_token") break;
    else throw accountError(`Sign-in failed: ${code}.`);
  }
  throw accountError("The code expired. Run priozar login again.");
}

export async function refresh(
  network: AccountNetwork,
  service: SignInService,
  clientId: string,
  refreshToken: string,
): Promise<Tokens> {
  const answer = await call(
    network,
    service.tokenEndpoint,
    form({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId,
      resource: service.resource,
    }),
  );
  if (answer.status !== 200) {
    if (errorCode(answer.body) === "invalid_grant")
      throw accountError("Your sign-in has ended. Run priozar login again.");
    throw accountError(`Could not renew sign-in: ${errorCode(answer.body)}.`);
  }
  return read(tokenSchema, answer.body, service.tokenEndpoint.host);
}

/** Best effort: the local token is removed whatever the server answers. */
export async function revoke(
  network: AccountNetwork,
  service: SignInService,
  clientId: string,
  refreshToken: string,
): Promise<boolean> {
  if (!service.revocationEndpoint) return false;
  const answer = await call(
    network,
    service.revocationEndpoint,
    form({ token: refreshToken, client_id: clientId }),
  );
  return answer.status === 200;
}

/**
 * The address the person signed in with, to name a refused account. It comes
 * straight from the sign-in server and is only ever shown, never trusted.
 */
export function signedInAs(tokens: Tokens): string | undefined {
  try {
    const claims = JSON.parse(
      Buffer.from(tokens.id_token!.split(".")[1]!, "base64url").toString(),
    ) as { email?: unknown };
    return typeof claims.email === "string" &&
      /^[\x21-\x7e]{1,254}$/.test(claims.email)
      ? claims.email
      : undefined;
  } catch {
    return undefined;
  }
}

export async function requestAccount(
  network: AccountNetwork,
  service: SignInService,
  tokens: Tokens,
): Promise<CloudAccount> {
  const answer = await call(
    network,
    new URL("/whoami?include=account", service.server),
    { headers: { authorization: `Bearer ${tokens.access_token}` } },
    ATTEMPTS,
  );
  if (answer.status === 403) {
    const who = signedInAs(tokens);
    throw accountError(
      `${who ? `Signed in as ${who}, but that` : "Signed in, but this"} account is not an active member of an organization.\nTo use another account, run priozar login and open the link in a private window.`,
    );
  }
  if (answer.status === 401)
    throw accountError("The service did not accept this sign-in.");
  if (answer.status !== 200)
    throw accountError(
      `The service could not confirm the account (${answer.status}).`,
    );
  return read(cloudAccountSchema, answer.body, service.server.host);
}
