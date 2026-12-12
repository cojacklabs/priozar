# Priozar MCP

`@cojacklabs/priozar-mcp` is the Priozar Model Context Protocol server library.
It builds a transport-neutral MCP server whose tools are all read-only, so the
same code can run on a developer's machine over stdio and as the hosted,
anonymous service at `mcp.priozar.sh`.

Status: the server factory and the content tools exist: `priozar_about`,
`list_doctrines`, `get_doctrine`, `list_schemas`, `get_schema`,
`get_cli_reference`, `get_setup_guide` and `search_docs`, plus the same
documents as resources. Validation and generation tools, the stdio executable
and the Streamable HTTP handler follow. The design is in
`docs/planning/0.26/MCP_SERVER_DESIGN.md`.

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
