# Remote MCP Client Requirements

Checked: 2026-12-12. Input to `phase.decisions-threat-model-and-client-requirements`
for `feature.priozar-mcp-service-and-website`. These are vendor documentation
claims read on the date above; re-check before launch because all four clients
change quickly. "Not stated" means the page did not say, not that no limit
exists.

## Summary

| Client      | Remote MCP | Transport                        | No authentication                      | OAuth                                                   | Added by                                                        |
| ----------- | ---------- | -------------------------------- | -------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------- |
| ChatGPT     | Yes        | SSE and streaming HTTP           | Yes ("No authentication" is an option) | Yes; static client, CIMD or DCR                         | Settings, custom MCP server, on ChatGPT web only                |
| Claude      | Yes        | Streamable HTTP (SSE deprecated) | Yes ("authless")                       | Yes; callback `https://claude.ai/api/mcp/auth_callback` | Custom connector in claude.ai, Desktop and Cowork               |
| Grok Build  | Yes        | HTTP and SSE (stdio default)     | Yes; header and OAuth are optional     | Automatic for remote HTTP servers                       | `grok mcp add --transport http <name> <url>` or config file     |
| Antigravity | Yes        | Streamable HTTP via `serverUrl`  | Yes; headers and `oauth` are optional  | Dynamic client registration needs no config             | `~/.gemini/config/mcp_config.json` or `.agents/mcp_config.json` |

Every client in this table can connect to an anonymous remote server, so the
anonymous tier needs one HTTPS Streamable HTTP endpoint and no sign-in.

## ChatGPT

- Authentication options when creating a connector: OAuth, No authentication,
  and a mixed mode where `initialize` and tool listing need no authentication
  and per-tool security schemes decide the rest. Mixed mode could let one
  connector serve both Priozar tiers.
- OAuth: static credentials if given, otherwise Client ID Metadata Documents
  (CIMD) or Dynamic Client Registration (DCR). Refresh tokens need
  `offline_access` advertised in discovery metadata.
- URL: a public HTTPS MCP endpoint. Local servers need a Secure MCP Tunnel.
- Plans: custom MCP connections are documented for Business and Enterprise/Edu
  on ChatGPT web; mobile is not supported. Eligibility for Plus and Pro is not
  stated on the OpenAI pages (third-party sources disagree). Business admins
  and owners create and publish; Enterprise/Edu can grant creation by RBAC.
- Tools without a `readOnlyHint` annotation are treated as write actions and
  need confirmation, so every anonymous tool must set `readOnlyHint: true`.
- Deep research can use custom connectors for read and fetch only.
- The first 512 characters of server instructions should be self-contained.
- Not stated: tool-count limit, response-size limit, timeout.

Sources: https://developers.openai.com/api/docs/guides/developer-mode.md and
https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-connectors

## Claude

- Remote servers are reached from Anthropic's cloud, not the user's machine, so
  the server must be publicly reachable over HTTPS.
- Streamable HTTP is recommended; legacy HTTP+SSE is being phased out and
  directory submission requires Streamable HTTP.
- Authless and OAuth servers are both supported. Directory listing, which we
  may want later, additionally asks for OAuth 2.0 where authentication is
  required, `readOnlyHint` or `destructiveHint` on tools, and at most 25,000
  tokens per tool result.
- Timeout in claude.ai and Desktop: 300 seconds.
- Custom connectors are documented for Free (one connector), Pro, Max, Ultra,
  Team and Enterprise; an older article lists fewer plans.

Sources: https://support.claude.com/en/articles/11175166-custom-connectors and
https://www.claude.com/docs/connectors/building

## Grok Build

- `grok mcp add --transport http <name> <url>` adds a remote server; the
  default transport is stdio, and `sse` is also accepted.
- Configuration lives in `~/.grok/config.toml` under `[mcp_servers.<name>]`
  with `url` and `headers`. Claude Code style `.mcp.json` files are also read.
- OAuth is handled automatically for remote HTTP servers; a static header can
  be passed with `--header`.
- Diagnostics: `grok mcp list`, `grok mcp doctor`, and `/mcps` in a session.
- The xAI API has a separate remote MCP tool (tools array with
  `allowed_tools`, authorization token and headers). That is not Grok Build.

Sources: https://docs.x.ai/build/features/mcp-servers and
https://docs.x.ai/developers/tools/remote-mcp

## Antigravity

- Global config: `~/.gemini/config/mcp_config.json`. Workspace config:
  `.agents/mcp_config.json`.
- A remote Streamable HTTP server uses `serverUrl`; a local server uses
  `command`. One transport per entry. The docs conflict on whether the legacy
  `url` field still works, so documentation for users should use `serverUrl`.
- Optional `headers`, `oauth` (manual `clientId` and `clientSecret`),
  `timeoutSeconds` and `disabled`. Defaults: 5 minutes to connect, 3 minutes per
  tool call.

Sources: https://antigravity.google/docs/mcp and
https://developers.google.com/workspace/guides/configure-mcp-servers

## Consequences for the design

1. One public HTTPS endpoint speaking Streamable HTTP is enough for all four
   clients. Serve SSE only if a target client turns out to need it.
2. Anonymous tools must all set `readOnlyHint: true`, return less than 25,000
   tokens per result, and finish well inside 3 minutes. Aim for seconds.
3. Sign-in tier: OAuth with discovery metadata, DCR and CIMD support, and
   `offline_access` advertised. ChatGPT's mixed mode may allow one connector for
   both tiers; this needs a prototype to confirm.
4. Anthropic and OpenAI call the server from their clouds, so rate limits must
   not assume one client IP per user. Limits should be per tool, per request
   size and global, with per-IP limits only as a secondary control.
5. ChatGPT availability is plan and platform limited (web, Business and
   Enterprise/Edu documented). The website's connect guide must say so.

## Not yet researched

Codex, Gemini CLI, Claude Code, Cursor and VS Code Copilot. Existing notes
cover Claude Code and Gemini CLI MCP configuration in
`claude-code-architecture-notes.md` and `gemini-cli-architecture-notes.md`.
