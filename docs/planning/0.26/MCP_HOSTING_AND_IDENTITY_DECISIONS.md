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

### 2. Sign-in: Clerk

Clerk is the OAuth authorization server for the signed-in memory tier. Clerk's
MCP guide turns on Dynamic client registration in the dashboard and ships
Protected Resource Metadata handlers for Node servers, which is what ChatGPT,
Claude, Grok Build and Antigravity use to find the authorization server.

Open point to verify in phase 2: one third-party source says the newest MCP
specification deprecates dynamic client registration in favour of Client ID
Metadata Documents. ChatGPT already lists CIMD and DCR. Before building, read
the current MCP authorization specification and confirm Clerk supports whatever
the clients prefer. Clerk's own guidance today requires DCR.

Alternatives considered: WorkOS AuthKit, Supabase Auth.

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
- Phase 5 (signed-in memory) starts by confirming DCR and CIMD support.
- Phase 6 (deploy) needs the Cloudflare approval, the Railway project and the DNS
  records.
- The two older domain-reservation issues for autoforge.sh and autoforgerai.com
  are superseded by priozar.sh and should be closed when the release plan is
  next updated.
