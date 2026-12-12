export interface ServiceLimits {
  /**
   * Requests per minute from one source address. A source is not a user:
   * Claude and ChatGPT call from shared addresses, so this is generous and the
   * per-tool and global ceilings are the real protection.
   */
  perSourcePerMinute: number;
  perToolPerMinute: number;
  globalPerMinute: number;
  concurrent: number;
  concurrentPerSource: number;
  /** Time allowed to receive a request and to answer it. */
  requestTimeoutMs: number;
}

export interface ServiceConfig {
  port: number;
  /** Browser origins allowed to call the MCP endpoint. */
  allowedOrigins: string[];
  /**
   * How many reverse proxies in front of the service append to
   * X-Forwarded-For. 0 ignores the header, so callers cannot spoof a source.
   */
  trustedProxyHops: number;
  limits: ServiceLimits;
}

export const DEFAULT_LIMITS: ServiceLimits = {
  perSourcePerMinute: 600,
  perToolPerMinute: 1_200,
  globalPerMinute: 3_000,
  concurrent: 50,
  concurrentPerSource: 20,
  requestTimeoutMs: 5_000,
};

function integer(
  env: NodeJS.ProcessEnv,
  name: string,
  fallback: number,
  minimum: number,
): number {
  const raw = env[name];
  if (raw === undefined || raw === "") return fallback;
  const value = Number(raw);
  if (!Number.isInteger(value) || value < minimum) {
    throw new Error(`${name} must be a whole number of at least ${minimum}.`);
  }
  return value;
}

/** Reads configuration and fails at startup rather than guessing. */
export function loadConfig(env: NodeJS.ProcessEnv): ServiceConfig {
  return {
    port: integer(env, "PORT", 8080, 0),
    allowedOrigins: (env.ALLOWED_ORIGINS ?? "")
      .split(",")
      .map((origin) => origin.trim())
      .filter(Boolean),
    trustedProxyHops: integer(env, "TRUSTED_PROXY_HOPS", 0, 0),
    limits: {
      perSourcePerMinute: integer(
        env,
        "LIMIT_PER_SOURCE_PER_MINUTE",
        DEFAULT_LIMITS.perSourcePerMinute,
        1,
      ),
      perToolPerMinute: integer(
        env,
        "LIMIT_PER_TOOL_PER_MINUTE",
        DEFAULT_LIMITS.perToolPerMinute,
        1,
      ),
      globalPerMinute: integer(
        env,
        "LIMIT_GLOBAL_PER_MINUTE",
        DEFAULT_LIMITS.globalPerMinute,
        1,
      ),
      concurrent: integer(
        env,
        "LIMIT_CONCURRENT",
        DEFAULT_LIMITS.concurrent,
        1,
      ),
      concurrentPerSource: integer(
        env,
        "LIMIT_CONCURRENT_PER_SOURCE",
        DEFAULT_LIMITS.concurrentPerSource,
        1,
      ),
      requestTimeoutMs: integer(
        env,
        "REQUEST_TIMEOUT_MS",
        DEFAULT_LIMITS.requestTimeoutMs,
        100,
      ),
    },
  };
}
