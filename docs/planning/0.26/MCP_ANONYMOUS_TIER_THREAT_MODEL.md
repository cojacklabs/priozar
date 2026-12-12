# Anonymous MCP Tier: Threat Model and Abuse Limits

Status: draft for approval. Feature: `feature.priozar-mcp-service-and-website`.
Client facts are in `research/mcp-client-requirements.md`.

## Scope

The anonymous tier is one public HTTPS endpoint on priozar.sh that speaks
Streamable HTTP MCP with no sign-in. It is stateless and read-only. The signed-in
memory tier has its own model and is out of scope here.

### Tools allowed in this tier

Every tool is annotated `readOnlyHint: true` and is a pure function of its
input and a build-time bundle shipped with the service:

- list and read doctrines, templates, JSON schemas, CLI reference and setup
  guides (static content from the release);
- validate a document or planning payload the client supplies against a bundled
  schema and return diagnostics;
- generate a planning artifact or agent instruction block from supplied input
  and return it as text.

### What the tier never does

- Store anything a client sends, in a database, file, cache or log body.
- Read or write a user's project, `.priozar/` state, credentials or Git data.
- Fetch a URL on a client's behalf. No tool accepts a URL, hostname or path
  that the server resolves.
- Execute client-supplied code, commands or templates with logic.
- Call a model provider. No tool spends our model budget.

Anything outside this list needs a new decision and, if it writes or holds
data, belongs in the signed-in tier.

## Assets

1. Availability of the service and the cost to run it.
2. The integrity of returned content. Agents will follow what we return.
3. Client privacy: anything an agent sends may contain private project text.
4. The reputation of the priozar.sh name.

## Threats and controls

| #   | Threat                                    | Control                                                                                                                                                                                    |
| --- | ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | Request flooding and cost amplification   | Global and per-tool rate limits at the edge, a per-request CPU time budget, and a hard concurrency cap. Static tools are cached and cost near zero.                                        |
| 2   | Oversized or deeply nested input          | Request body cap, JSON depth cap and a string length cap per field, enforced before parsing. Validation tools reject, never truncate silently.                                             |
| 3   | Regex or schema denial of service         | Bundled schemas only, no client-supplied schemas or patterns. Validation runs under a time budget and aborts with a clear error.                                                           |
| 4   | SSRF                                      | No tool takes a URL, host or path. Schemas must not use remote `$ref`. Egress from the service is denied by network policy.                                                                |
| 5   | Prompt injection through returned content | Returned text is only our own bundled content or a deterministic transform of the caller's own input. We never echo content from third parties. Tool descriptions are static and reviewed. |
| 6   | Poisoned or tampered bundle               | Bundle is built in CI from the tagged release, hashed, and the running hash is exposed by a `version` tool and a health route for comparison.                                              |
| 7   | Leaking client data through logs          | Logs hold timestamp, tool name, status, latency and size only. No request or response bodies, no client identifiers beyond a coarse rate-limit key.                                        |
| 8   | Client confusion between tiers            | Anonymous tier tool names and descriptions say read-only and stateless. Memory-tier tools are never listed on the anonymous endpoint.                                                      |
| 9   | Scraping the whole content set            | Accepted. Content is public documentation. Rate limits keep it from harming availability.                                                                                                  |
| 10  | Impersonation of the service              | One canonical hostname, HSTS, and connect guides that show the exact URL. We will not run a second public endpoint.                                                                        |

## Limits (initial values, to be tuned from measurements)

| Limit                            | Value                                |
| -------------------------------- | ------------------------------------ |
| Request body                     | 64 KiB                               |
| JSON nesting depth               | 16                                   |
| Any single string field          | 32 KiB                               |
| Tool response                    | 20,000 tokens, below Claude's 25,000 |
| Tool execution time              | 5 seconds, abort and return an error |
| Per key rate limit               | 60 requests per minute               |
| Per tool global rate limit       | set from load tests                  |
| Concurrent requests per instance | set from load tests                  |
| Idle session lifetime            | none held; each request is complete  |

Rate-limit key: Anthropic and OpenAI call from their clouds, so many users
share a source address. The key is therefore not a user identity. Use the
client-provided session id and source network together, keep per-tool and global
ceilings as the real protection, and never treat a per-IP limit as sufficient.

## Residual risks we accept

- Anyone can read the public content and call the tools.
- A determined attacker can spend our compute up to the global ceilings. The
  ceilings, caching and edge limits cap cost; they do not prevent it.
- A client agent may mishandle what we return. We keep outputs plain text and
  deterministic to limit that.

## Open questions for the next task

- Where the edge limits run, which depends on the hosting decision.
- Whether the signed-in tier shares the hostname. A separate hostname would keep
  the anonymous tier's limits and logs simple; ChatGPT's mixed mode would
  instead allow one connector for both.

## Acceptance tests for the phase that builds this tier

1. A request with a 65 KiB body is rejected before parsing.
2. A tool call cannot cause an outbound network request.
3. Two sequential calls cannot observe each other's input.
4. Every listed tool has `readOnlyHint: true`.
5. Log output for a call with a unique marker string in its input never
   contains that string.
