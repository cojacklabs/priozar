# priozar.sh Website Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the static priozar.sh site in `apps/website`, ready to deploy but not deployed.

**Architecture:** Astro renders every page to HTML at build time. Client settings and site constants are plain TypeScript data shared by the HTML pages and their Markdown versions; the three docs pages come from `docs/`. Caddy serves the output in its own container.

**Tech Stack:** Astro 7, `marked`, `@fontsource/ibm-plex-mono`, `@fontsource/inter`, vitest, `node-html-parser`, Caddy 2.

**Spec:** `docs/planning/0.26/WEB_SITE_DESIGN.md`

## Global Constraints

- `apps/website` is private, named `@cojacklabs/priozar-website`, Node `>=22.23.4`, imports no workspace package.
- MCP address `https://mcp.priozar.sh/mcp` and site `https://priozar.sh` are each defined once, in `src/data/site.ts`.
- Footer text `v<version>` comes from the root `package.json`; no version is typed in a page.
- Colours: background `#0B0F0E`, panel `#101715`, border `#24332D`, text `#E6EDE9`, muted `#A9BAB2`, accent `#5EE6A8`.
- Headings, navigation and code use IBM Plex Mono; body uses Inter. Wordmark `priozar_`, accent underscore.
- Headline: `Give your coding agents a memory that stays in your repo.`
- Under the connect panel: `No account. Read-only: it never touches your files.`
- No request to another origin. No analytics. Usable at 390 px.
- Nothing is deployed and no DNS changes.

## Review Focus

- JavaScript off: all four client settings are still readable (Task 2).
- Pasted JSON settings must parse (Task 2).
- `/connect/claude`, a `.md` path and an unknown path must answer 200, readable text and 404 from the container (Task 5).
- A change to `docs/` or the root version must not serve a cached build (Task 1).
- A doc renamed or a new relative link must not become a dead link (Task 3).

---

### Task 1: App, theme, layout and version footer

**Files:**

- Create: `apps/website/{package.json,astro.config.mjs,tsconfig.json,turbo.json,vitest.config.ts}`
- Create: `apps/website/src/{data/site.ts,layouts/Layout.astro,styles/theme.css,pages/index.astro,pages/404.astro}`
- Create: `apps/website/test/{dist.ts,layout.test.ts}`
- Modify: `packages/config/src/check-boundaries.mjs`, `.gitignore`, `.prettierignore`, `pnpm-lock.yaml`

**Interfaces:**

- Produces: `SITE_URL`, `MCP_URL`, `REPO_URL` (`https://github.com/cojacklabs/autoforge`), `VERSION: string`, `SETUP_COMMANDS: string[]` (`npm install -g @cojacklabs/priozar`, `priozar attach "$PWD"`, `priozar recap`).
- Produces: `Layout.astro` with props `{ title: string; description: string }`; header nav `connect` (`/connect`), `install` (`/#install`), `for agents` (`/agents`), `docs` (`/docs/quickstart`).
- Produces: test helpers `page(route: string): HTMLElement` (`"/"` reads `dist/index.html`, `"/x"` reads `dist/x.html`) and `distFiles(): string[]`.

- [ ] **Step 1: Write the failing tests** in `layout.test.ts`

```ts
it("shows the npm package version in the footer", () => {
  expect(page("/").querySelector("footer")!.text).toContain(
    `v${rootPackage.version}`,
  );
});
it("keeps text at 4.5:1 on both surfaces", () => {
  for (const fg of ["#E6EDE9", "#A9BAB2", "#5EE6A8"])
    for (const bg of ["#0B0F0E", "#101715"])
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
});
it("rebuilds when docs or the root version change", () => {
  expect(turboJson.tasks.build.inputs).toEqual(
    expect.arrayContaining([
      "$TURBO_DEFAULT$",
      "$TURBO_ROOT$/package.json",
      "$TURBO_ROOT$/docs/QUICKSTART.md",
      "$TURBO_ROOT$/docs/PRIOZAR_CLI_REFERENCE.md",
      "$TURBO_ROOT$/docs/PRIOZAR_AGENT_SETUP_GUIDE.md",
    ]),
  );
});
```

`contrast` is the WCAG relative-luminance ratio, written in the test. The test also asserts `theme.css` contains each of the six colour values.

- [ ] **Step 2: Run** `pnpm --filter @cojacklabs/priozar-website test` — expected FAIL (no build output).
- [ ] **Step 3: Implement.** `astro.config.mjs`: `site: SITE_URL` value, `output: "static"`, `trailingSlash: "never"`, `build: { format: "file" }`. Scripts: `build` = `astro build`, `typecheck` = `astro sync && tsc --noEmit`, `test` = `vitest run`, `format:check` = prettier over `src/**/*.{ts,css}`, `test/**/*.ts`, `*.{json,mjs,md}`. `turbo.json` extends `//`, sets the inputs above and tag `app`. `VERSION` is imported from `../../../../package.json`. Boundary policy entry `apps/website` with `allow: []`, `private: true`. Ignore `.astro/`.
- [ ] **Step 4: Run** `pnpm exec turbo run build typecheck test format:check --filter=@cojacklabs/priozar-website` and `node packages/config/src/check-boundaries.mjs` — expected PASS.
- [ ] **Step 5: Commit** `feat(website): add the Astro site shell with the release version footer`

### Task 2: Client settings, home connect panel and connect guides

**Files:**

- Create: `apps/website/src/data/clients.ts`, `apps/website/src/components/ConnectPanel.astro`
- Create: `apps/website/src/pages/connect/index.astro`, `apps/website/src/pages/connect/[client].astro`
- Modify: `apps/website/src/pages/index.astro`
- Test: `apps/website/test/connect.test.ts`

**Interfaces:**

- Produces: `interface Client { id: "claude" | "chatgpt" | "antigravity" | "grok-build"; name: string; settings: { label: string; code: string; language: "text" | "bash" | "json" }[]; steps: string[]; limits: string[]; source: string; checked: string }` and `CLIENTS: readonly Client[]` in that id order.

Values come from `docs/planning/0.26/research/mcp-client-requirements.md` (`checked: "2026-12-12"`). Settings:

| Client      | Setting                                                                                                                                |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| claude      | the address for claude.ai and Desktop; `claude mcp add --transport http priozar <MCP_URL>` for Claude Code                             |
| chatgpt     | the address, with "No authentication"                                                                                                  |
| antigravity | `{"mcpServers":{"priozar":{"serverUrl":"<MCP_URL>"}}}`, formatted, for `~/.gemini/config/mcp_config.json` or `.agents/mcp_config.json` |
| grok-build  | `grok mcp add --transport http priozar <MCP_URL>`                                                                                      |

ChatGPT limits say: documented for Business and Enterprise/Edu on ChatGPT web, not mobile, Plus and Pro not stated.

- [ ] **Step 1: Write the failing tests**

```ts
it("shows every client's settings on the home page without scripts", () => {
  const panel = page("/").querySelector("#connect")!;
  for (const c of CLIENTS)
    for (const s of c.settings) expect(panel.text).toContain(s.code);
  expect(panel.querySelectorAll("[hidden]")).toHaveLength(0);
  expect(panel.text).toContain(
    "No account. Read-only: it never touches your files.",
  );
});
it("offers each client as a button", () => {
  expect(page("/").querySelectorAll("#connect button")).toHaveLength(4);
});
it("has JSON settings that parse", () => {
  for (const s of CLIENTS.flatMap((c) => c.settings).filter(
    (s) => s.language === "json",
  ))
    expect(JSON.parse(s.code).mcpServers.priozar.serverUrl).toBe(MCP_URL);
});
it("states ChatGPT's limits on its guide", () => {
  expect(page("/connect/chatgpt").text).toContain("Business");
  expect(page("/connect/chatgpt").text).toContain("mobile");
});
```

Also: each `/connect/<id>` contains its settings, limits and source link; the home page contains the headline and every `SETUP_COMMANDS` line.

- [ ] **Step 2: Run** the package tests — expected FAIL.
- [ ] **Step 3: Implement.** The panel renders every client block; an inline script hides all but the selected one and sets `aria-pressed`. Long commands wrap (`white-space: pre-wrap; overflow-wrap: anywhere`).
- [ ] **Step 4: Run** — expected PASS.
- [ ] **Step 5: Commit** `feat(website): add the connect panel and client guides`

### Task 3: Docs pages from `docs/`

**Files:**

- Create: `apps/website/src/lib/docs.ts`, `apps/website/src/pages/docs/[slug].astro`
- Test: `apps/website/test/docs.test.ts`, `test/website-docs.test.ts` (root)

**Interfaces:**

- Produces: `DOCS: readonly { slug: "quickstart" | "cli" | "agent-setup"; title: string; source: string; markdown: string }[]` (`source` is the repo path; `markdown` has links already rewritten) and `rewriteLinks(markdown: string, sourcePath: string): string`.

- [ ] **Step 1: Write the failing tests**

```ts
expect(
  rewriteLinks("[a](PRIOZAR_CLI_REFERENCE.md#x)", "docs/QUICKSTART.md"),
).toBe("[a](/docs/cli#x)");
expect(
  rewriteLinks("[a](./CROSS_AGENT_HANDOFFS.md)", "docs/QUICKSTART.md"),
).toBe(`[a](${REPO_URL}/blob/main/docs/CROSS_AGENT_HANDOFFS.md)`);
expect(rewriteLinks("[a](../README.md)", "docs/QUICKSTART.md")).toBe(
  `[a](${REPO_URL}/blob/main/README.md)`,
);
expect(rewriteLinks("[a](#top) [b](https://x.dev)", "docs/QUICKSTART.md")).toBe(
  "[a](#top) [b](https://x.dev)",
);
```

Also: each `/docs/<slug>` page has one `h1` equal to the source's first heading. The root test reads the three source files and asserts each exists and every relative link in them resolves to a file.

- [ ] **Step 2: Run** — expected FAIL.
- [ ] **Step 3: Implement** with `?raw` imports of the three files and `marked` for HTML.
- [ ] **Step 4: Run** package tests and `pnpm exec vitest run test/website-docs.test.ts` — expected PASS.
- [ ] **Step 5: Commit** `feat(website): publish the quickstart, CLI reference and agent setup guide`

### Task 4: Markdown versions, `llms.txt`, agent and privacy pages

**Files:**

- Create: `apps/website/src/lib/markdown.ts`, `apps/website/src/pages/{agents.astro,agents.md.ts,privacy.astro,llms.txt.ts,connect.md.ts}`, `apps/website/src/pages/connect/[client].md.ts`, `apps/website/src/pages/docs/[slug].md.ts`
- Test: `apps/website/test/agents.test.ts`, `apps/website/test/links.test.ts`

**Interfaces:**

- Consumes: `CLIENTS`, `DOCS`, `VERSION`, `SITE_URL`.
- Produces: `clientMarkdown(client: Client): string`, `connectMarkdown(): string`, `agentsMarkdown(): string`, `llmsText(): string`.

- [ ] **Step 1: Write the failing tests**

```ts
it("serves Markdown beside every guide and doc", () => {
  for (const c of CLIENTS)
    expect(file(`connect/${c.id}.md`)).toContain(c.settings[0].code);
  for (const d of DOCS) expect(file(`docs/${d.slug}.md`)).toBe(d.markdown);
});
it("lists only pages that exist in llms.txt, with the version", () => {
  const text = file("llms.txt");
  expect(text).toContain(`v${rootPackage.version}`);
  for (const [, path] of text.matchAll(/\(https:\/\/priozar\.sh\/([^)]+)\)/g))
    expect(distFiles()).toContain(path);
});
```

`links.test.ts`, over every built HTML page: each `href` starting `/` resolves to a file in `dist`; every `script[src]`, `link[href]`, `img[src]` and CSS `url()` is same-origin.

`/agents` must say: connect the MCP server; run the `SETUP_COMMANDS` in the project; ask the user before installing; the hosted server does not remember projects. `/privacy` must say: the MCP service logs time, route, status, duration, method and tool name, not request bodies, headers or addresses; the hosting platform may record addresses; the site sets no cookies and has no analytics.

- [ ] **Step 2: Run** — expected FAIL.
- [ ] **Step 3: Implement.** `.md.ts` and `.txt.ts` are Astro static endpoints.
- [ ] **Step 4: Run** — expected PASS.
- [ ] **Step 5: Commit** `feat(website): add plain-text instructions for agents and a privacy page`

### Task 5: Container, Railway configuration and README

**Files:**

- Create: `apps/website/{Dockerfile,Caddyfile,railway.json,README.md}`

**Interfaces:**

- Consumes: the `build` script; build context is the repository root.

- [ ] **Step 1:** Write a two-stage `Dockerfile` (`node:24-alpine` builds with `pnpm install --frozen-lockfile --filter "@cojacklabs/priozar-website..."`; `caddy:2-alpine` serves `dist`, non-root). `Caddyfile`: listen on `{$PORT:8080}`, `try_files {path} {path}.html`, `.md` as `text/markdown; charset=utf-8`, `404.html` with status 404, `X-Content-Type-Options nosniff`, a `Content-Security-Policy` limited to `'self'` plus the hash of the inline script or an external script file. `railway.json`: that Dockerfile, health check `/`, watch patterns `apps/website/**`, `docs/**`, `package.json`.
- [ ] **Step 2: Build** `docker build -f apps/website/Dockerfile -t priozar-website:local .` — expected success.
- [ ] **Step 3: Verify** on a local port: `/`, `/connect/claude`, `/connect/claude.md`, `/llms.txt` answer 200 with those content types; `/nope` answers 404; stop and remove only that container.
- [ ] **Step 4: Verify** the MCP image still builds: `docker build -t priozar-service:local .`
- [ ] **Step 5:** View the site in a browser at desktop and 390 px widths; switch every tab.
- [ ] **Step 6: Commit** `build: add the website container and Railway configuration`
