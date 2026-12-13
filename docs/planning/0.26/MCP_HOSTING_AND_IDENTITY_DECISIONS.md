# MCP Service: Hosting, Sign-in and priozar.sh Layout

Status: decided with the project owner on 2026-12-12. Feature:
`feature.priozar-mcp-service-and-website`. Related:
`MCP_ANONYMOUS_TIER_THREAT_MODEL.md` and `research/mcp-client-requirements.md`.

## Decisions

### 1. Hosting: Railway

The website and the MCP service run on Railway. The anonymous tier is a
stateless Node service. The memory tier later adds a service and a Postgres
database in the same project.

Alternatives considered: Vercel (edge limits built in, but the owner chose
Railway), Cloudflare Workers (cheapest at scale, different runtime from the
Node packages we already ship).

Consequence: Railway provides no edge rate limiting or WAF of its own, and the
threat model depends on them (rows 1 to 3). Rate limits must therefore run
twice: in the application as the guarantee, and at an edge in front of Railway.

### 2. Sign-in: WorkOS AuthKit (shared across Priozar and other apps)

Decided 2026-12-12; supersedes an earlier choice of Clerk the same day.

WorkOS AuthKit is the sign-in platform for the memory tier and for the owner's
other applications. One WorkOS environment can hold several applications that
share users and organizations, each with its own client ID, redirect URIs and
session policy. That gives one directory of users across products, which is the
requirement that decided it. Clerk treats one application as one user pool and
offers satellite domains only for sharing sessions across domains of the same
app.

Supported by AuthKit: Google, Microsoft, GitHub and Apple sign-in, plus GitLab,
LinkedIn, Slack and others. WorkOS Connect acts as the OAuth server for MCP
clients: Client ID Metadata Documents (off by default; enable under Connect,
Configuration), Dynamic Client Registration as a fallback for older clients, and
Protected Resource Metadata. The MCP specification dated 2026-07-28 deprecates
dynamic registration in favour of Client ID Metadata Documents, so both are
enabled until the clients move.

Alternatives considered: Clerk (MCP-ready, but one user pool per application),
Supabase Auth.

Checks to make before the memory tier is built (first task of
`phase.signed-in-hosted-project-memory`):

1. Facebook sign-in is not listed for WorkOS or confirmed for Clerk. Decide
   whether it is required; if so test a generic OpenID Connect connection.
2. Confirm the WorkOS dashboard can show signed-in users per application. Shared
   directories may only show one combined list.
3. Environment choice: Ryni already uses WorkOS. Putting Priozar in the same
   environment gives both products one user pool. Default to a separate
   environment for Priozar unless a shared pool is wanted deliberately.
4. Confirm ChatGPT's callback URL and token endpoint expectations. Claude's are
   documented: callback `https://claude.ai/api/mcp/auth_callback`, PKCE `S256`,
   refresh tokens, authorization server reachable from Anthropic's egress range.
5. Per-application branding in shared environments: one source dates it after
   today. Verify before relying on it.

### 3. Hostnames under priozar.sh

| Hostname            | Purpose                                                                                  | Tier      |
| ------------------- | ---------------------------------------------------------------------------------------- | --------- |
| `priozar.sh`        | Website, docs, connect guides (redirects to www if the DNS host cannot flatten the apex) | none      |
| `mcp.priozar.sh`    | Public MCP endpoint at `/mcp`                                                            | anonymous |
| `memory.priozar.sh` | Signed-in MCP endpoint at `/mcp`, plus OAuth pages                                       | signed-in |

Two hostnames, not one with mixed authentication, so the anonymous endpoint's
limits, logs and tool list stay simple and nothing from the memory tier can
appear on it (threat model row 8). Users add two connectors if they want both.
ChatGPT's mixed mode stays an option to revisit.

### 4. DNS and edge

Railway gives no A records or static IPs; a root domain needs CNAME flattening or
an ALIAS record at the DNS host, otherwise the sources advise moving the zone to
Cloudflare, and some users report apex verification stalling even there.
Recommended: put the zone on Cloudflare DNS, proxy `mcp.` and `memory.` through
it for edge rate limiting and WAF, and add the apex and `www` as separate custom
domains on Railway. **Not yet approved**: this adds a vendor and needs the
owner's approval before phase 6.

### 5. Data

The anonymous tier stores nothing. The memory tier's data location, retention,
export and deletion rules are decided in `phase.signed-in-hosted-project-memory`
before any user data is accepted. Railway region is chosen then.

## Consequences for the phases

- Phase 3 (hosted anonymous service) must implement limits in the application
  and not rely on the platform.
- Phase 5 (signed-in memory) starts with the five WorkOS checks above.
- Phase 6 (deploy) needs the Cloudflare approval, the Railway project and the DNS
  records.
- The two older domain-reservation issues for autoforge.sh and autoforgerai.com
  are superseded by priozar.sh and should be closed when the release plan is
  next updated.
