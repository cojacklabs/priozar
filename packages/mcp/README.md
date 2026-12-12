# Priozar MCP

`@cojacklabs/priozar-mcp` is the Priozar Model Context Protocol server library.
It builds a transport-neutral MCP server whose tools are all read-only, so the
same code can run on a developer's machine over stdio and as the hosted,
anonymous service at `mcp.priozar.sh`.

Status: the server, content tools, input tools and the `priozar-mcp` stdio
command exist. The Streamable HTTP handler for the hosted service follows. The
design is in `docs/planning/0.26/MCP_SERVER_DESIGN.md`.

## Use it locally

`priozar-mcp` runs the server over stdio and adds four read-only tools about one
project: `project_status`, `project_recap`, `project_context` and `check_path`.
It calls the installed `priozar` CLI. Until the package is published, build it
here and point a client at the built file. For Claude Code:

```bash
pnpm --filter @cojacklabs/priozar-mcp build
claude mcp add priozar -- node "$PWD/packages/mcp/dist/stdio.js" --project "$PWD"
```

`project_context` returns the packet that `priozar context` last wrote; it does
not regenerate it, because that writes files.

`validate_input` checks structure only: the CLI also applies cross-field rules
and checks against project state. Input is limited to 64 KiB, 32 KiB per string
and 16 levels of nesting, and callers cannot supply a schema.

## Content

`content/bundle.json` is generated from the CLI sources and docs. Do not edit it
by hand. After changing doctrines, input schemas, the CLI reference or the agent
setup guide, run `node scripts/build_mcp_content.mjs` from the repository root
and commit the result. A test fails while the bundle is out of date.

## Rules

- Every tool is registered with `readOnlyHint: true`, `destructiveHint: false`
  and `openWorldHint: false`. A tool definition cannot change that.
- Tool inputs are strict objects: unknown arguments are rejected.
- No tool accepts a URL, hostname or file path that the server resolves.
- Rate limits, request size caps and logging policy belong to the hosted
  service, not to this library.

## Releasing

`PACKAGE_VERSION` in `src/server.ts` must equal the `version` in `package.json`.
A test fails when they differ, so update it in the same commit as
`pnpm release:version`.
