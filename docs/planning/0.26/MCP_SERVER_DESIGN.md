# Priozar MCP Server Design

Status: draft for approval. Feature: `feature.priozar-mcp-service-and-website`,
phase `phase.shared-mcp-server-package`. Inputs:
`research/mcp-client-requirements.md`, `MCP_ANONYMOUS_TIER_THREAT_MODEL.md`,
`MCP_HOSTING_AND_IDENTITY_DECISIONS.md`.

## Goals

One MCP server library that runs in two places:

- **Hosted, anonymous** at `mcp.priozar.sh`: stateless, read-only tools over
  public Priozar content.
- **Local, stdio** on a developer's machine: the same content tools plus
  read-only tools about the project in the current directory.

The signed-in memory tier (`memory.priozar.sh`) is a later phase and builds on
the same library.

## Package layout

| Path                     | Name                          | Published | May depend on                                   |
| ------------------------ | ----------------------------- | --------- | ----------------------------------------------- |
| `packages/mcp`           | `@cojacklabs/priozar-mcp`     | yes       | protocol, config (dev)                          |
| `apps/service` (phase 3) | `@cojacklabs/priozar-service` | no        | protocol, core, sdk, providers, config, **mcp** |

`packages/mcp` is added to the boundary policy in
`packages/config/src/check-boundaries.mjs`. It holds:

- the **server factory**: registers tools and resources on an MCP server
  object, independent of transport;
- the **content bundle** and the tools over it;
- the **stdio entry point** (`priozar-mcp` executable);
- a **stateless Streamable HTTP handler** the hosted service mounts.

Rate limiting, request size caps and logging policy live in `apps/service`, not
in the library, because the local server needs none of them.

## The content problem

The doctrines, input schemas and agent instruction text the anonymous tier
should serve currently live in the root CLI source, which a published package is
not allowed to import (boundary policy). Moving them into `core` is a larger
refactor than this release needs.

Decision: a **generated content bundle**. A build script reads the doctrines,
the JSON form of the input schemas, the CLI reference and setup
guides, and writes `packages/mcp/content/bundle.json` plus a SHA-256 hash. A
test fails when the committed bundle differs from what the script produces, so
the bundle cannot silently drift from the CLI. The server exposes the hash so
anyone can compare the running service with a release.

## Tools

Templates are not served: Priozar has no built-in templates, only user-local
global ones, which are private to each user.

All tools set `readOnlyHint: true`, `destructiveHint: false`, and
`openWorldHint: false`. No tool accepts a URL, hostname or file path (threat
model rows 4 and 5).

### Anonymous and local

| Tool                          | Input                                                             | Returns                                       |
| ----------------------------- | ----------------------------------------------------------------- | --------------------------------------------- |
| `priozar_about`               | none                                                              | version, bundle hash, tier, limits, tool list |
| `list_doctrines`              | none                                                              | names and one-line summaries                  |
| `get_doctrine`                | `name` from enum                                                  | full doctrine text                            |
| `list_schemas`                | none                                                              | the input schema ids                          |
| `get_schema`                  | `id` from enum                                                    | JSON Schema                                   |
| `get_cli_reference`           | optional `section` from enum                                      | CLI reference text                            |
| `get_setup_guide`             | `agent` from enum (claude, codex, cursor, gemini, grok, generic)  | setup steps for that agent                    |
| `search_docs`                 | `query`, max 200 characters                                       | up to 10 ranked excerpts from the bundle      |
| `validate_input`              | `schema` from enum, `input` JSON                                  | `valid` plus diagnostics                      |
| `generate_agent_instructions` | `agent` from enum, `stateDirectory` of `.priozar` or `.autoforge` | the managed instruction block text            |

Every parameter that names content is an enum, so a caller cannot ask for
anything outside the bundle.

### Local only (stdio)

Read-only, run against the directory given by `--project` or the working
directory. All but `project_context` call the installed `priozar` executable
with fixed arguments and no shell:

| Tool              | Runs                          |
| ----------------- | ----------------------------- |
| `project_status`  | `priozar status`              |
| `project_recap`   | `priozar recap`               |
| `project_context` | reads `context/current.md`    |
| `check_path`      | `priozar check --path <path>` |

`priozar context` is not run because it writes a new packet on every call; the
tool returns the last one generated, which can be stale.

`check_path` is the one tool with a path argument. The path is passed as a
single argv element after `--path`, must be relative, must not contain `..` or
start with `-`, and is never interpreted by a shell. These tools are not
registered by the hosted service.

Write tools (`start`, `done`, `add`, `decide`, `pause`) are out of scope for
this release. ChatGPT treats unannotated tools as writes needing confirmation,
and a local write path deserves its own design with explicit confirmation.

### Resources

Each doctrine, schema and guide is also exposed as a resource at
`priozar://doctrines/<name>`, `priozar://schemas/<id>` and
`priozar://guides/<agent>` for clients that
prefer resources. Tools remain the primary surface because ChatGPT connectors
and several others use tools only.

## Transports

- **stdio**: `priozar-mcp` executable using the official
  `@modelcontextprotocol/sdk`.
- **Streamable HTTP**: the same SDK's transport in **stateless** mode, with no
  session id and a fresh server per request, matching the threat model's rule
  that no state is kept between requests. SSE is not offered unless a target
  client needs it.

## Server instructions

The first 512 characters of the server instructions are self-contained,
because ChatGPT reads those first: what Priozar is, that the server is
read-only, and the two or three tools to call first.

## Testing

- Every registered tool has `readOnlyHint: true` (anonymous acceptance test 4).
- Bundle drift test.
- Enum coverage: every bundled item is reachable through its `get_` tool.
- Property tests for limits are in the hosted service phase.
- A stdio smoke test starts the real executable, lists tools and calls
  `priozar_about`.

## Open decisions for the owner

1. **Package name** `@cojacklabs/priozar-mcp` and executable `priozar-mcp`.
2. **Whether the anonymous tier also exposes `generate_agent_instructions`.** It
   returns text derived only from the caller's two enum choices, so it carries
   no risk beyond the other content tools.
3. **Whether `search_docs` ships in the first release.** It is useful to
   agents but adds ranking code to maintain.
