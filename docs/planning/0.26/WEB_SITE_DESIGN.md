# priozar.sh Website Design

Status: approved by the owner on 2026-12-12.
Work item: `task.design-priozar-sh-as-the-central-entry-point-for-people-and-ai-agents`
in `phase.website-and-connect-guides`. Related:
[`MCP_HOSTING_AND_IDENTITY_DECISIONS.md`](MCP_HOSTING_AND_IDENTITY_DECISIONS.md),
[`research/mcp-client-requirements.md`](research/mcp-client-requirements.md).

## Intent

priozar.sh is where people and AI agents go to learn what Priozar is, connect
the Priozar MCP server to their tool, and set up memory in their own project.

## Goals

- A first-time visitor can copy the right connection setting from the home page.
- Each supported client has its own guide that states its limits honestly.
- An AI agent can read every instruction as plain text.
- Published docs are built from the Markdown in `docs/`, so there is one source.

## Non-goals for version one

Sign-in, the progress dashboard, dynamic routing, a web application, search,
a blog, analytics and a light theme.

## Anti-goals

- Implying that the hosted MCP server remembers a visitor's project. It teaches
  the framework; project memory is created locally by `priozar attach`.
- Publishing a connection setting that has not been checked against the
  vendor's current documentation.

## Approaches

| Approach                        | Trade-off                                                             |
| ------------------------------- | --------------------------------------------------------------------- |
| **Astro static site** (chosen)  | Adds one tool; pages and docs stay Markdown and ship as finished HTML |
| Next.js                         | A full web application to run for what is mostly reading pages        |
| Hand-written HTML, build script | Fewest dependencies, but navigation and docs rendering become ours    |

The owner chose Astro on 2026-12-12: a quick, simple front end with no dynamic
routing or web application.

## Look: Terminal

The owner chose this from three mockups on 2026-12-12.

| Role       | Value     |
| ---------- | --------- |
| Background | `#0B0F0E` |
| Panel      | `#101715` |
| Border     | `#24332D` |
| Text       | `#E6EDE9` |
| Muted text | `#A9BAB2` |
| Accent     | `#5EE6A8` |

Headings, navigation and code use IBM Plex Mono; body text uses Inter. The
wordmark is `priozar_` with an accent-coloured underscore. There is no logo.

## Pages

| Path                   | Content                                                             |
| ---------------------- | ------------------------------------------------------------------- |
| `/`                    | Headline, connect panel with client tabs, project setup, agent note |
| `/connect`             | List of clients and what connecting does and does not do            |
| `/connect/claude`      | claude.ai, Claude Desktop and Claude Code                           |
| `/connect/chatgpt`     | Including the documented plan and web-only limits                   |
| `/connect/antigravity` | `serverUrl` configuration                                           |
| `/connect/grok-build`  | `grok mcp add`                                                      |
| `/docs/quickstart`     | Built from `docs/QUICKSTART.md`                                     |
| `/docs/cli`            | Built from `docs/PRIOZAR_CLI_REFERENCE.md`                          |
| `/docs/agent-setup`    | Built from `docs/PRIOZAR_AGENT_SETUP_GUIDE.md`                      |
| `/agents`              | Setup instructions written for an AI agent                          |
| `/privacy`             | What the site and MCP service record                                |

Home page headline: "Give your coding agents a memory that stays in your repo."
Under the connect panel: "No account. Read-only: it never touches your files."

## For AI agents

- `/llms.txt` lists the pages with one line each.
- `/agents`, every `/connect/*` guide and every `/docs/*` page is also served as
  Markdown at the same path with `.md` appended.
- Every page is complete HTML without JavaScript. The only script switches the
  client tabs, and without it all four settings are shown.

## Version in the footer

Every page's footer shows the Priozar version, for example `v0.26.0`. The owner
requires that it match `@cojacklabs/priozar` on npm. The build reads it from the
root `package.json`, the manifest that package is published from; it is never
typed into a page. `/llms.txt` states the same version.

The site is deployed from the released commit, after the package is published,
and redeployed with each release. `@cojacklabs/priozar-mcp` keeps its own
version number and does not appear in the footer.

## Progress tracking

Version one has no dashboard and no link to one. The project setup section
shows `priozar recap`, which reports progress locally. The signed-in dashboard
will later live at `priozar.sh/dashboard`; its design belongs to
`task.design-opt-in-progress-sync-and-the-project-dashboard-on-priozar-sh`, and
whether it extends this site or is a separate app is decided there.

## How it is built and run

- New private workspace app `apps/website`, static output, no server rendering.
- Client names, settings and limits live in one data file used by the home
  page, the guides and the Markdown versions.
- The MCP address, `https://mcp.priozar.sh/mcp`, is defined once.
- Fonts are served by the site. Pages make no third-party requests.
- Its own Dockerfile and Railway configuration, as a second Railway service.
  The root `Dockerfile` stays the MCP service's and must still build afterwards.
- Added to the workspace boundary policy; it imports no other workspace package.

## Checks

- The build produces every page and Markdown version in the table.
- No broken internal links, including those rewritten from `docs/`.
- No request to another origin from any page.
- The footer version equals the root `package.json` version.
- Usable at 390 px width, keyboard reachable tabs, text contrast of 4.5:1.

## Before launch

In this order, each needing the owner's approval:

1. Publish `@cojacklabs/priozar` 0.26.0, which the install commands depend on.
2. Deploy the MCP service so `mcp.priozar.sh` answers.
3. Check every connect guide in the real client.
4. Deploy the site, confirm its footer matches `npm view`, and point
   `priozar.sh` at it.

Cloudflare in front of Railway is recommended and not yet approved. The Claude
Code command has not been checked against vendor documentation yet; Codex,
Gemini CLI, Cursor and VS Code guides wait until they are.

## Left to the builder

Component layout, the Markdown pipeline, the link rewriting method, the static
file server in the container and the exact page copy beyond the lines above.
