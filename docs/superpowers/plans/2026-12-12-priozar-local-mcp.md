# Local MCP Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** `priozar mcp` runs a project from an MCP client with no prior install.

**Architecture:** Project tools in the CLI call `main(argv, output)`. They are
passed into the existing `@cojacklabs/priozar-mcp` server, bundled by tsup.

**Tech Stack:** TypeScript, MCP SDK, zod, vitest, tsup.

**Spec:** `docs/planning/0.26/LOCAL_MCP_DESIGN.md`

## Global Constraints

- Node >= 20. stdout carries only the MCP protocol.
- Hosted anonymous server: same tools and annotations as today.
- No shell, no free-form command tool.
- Use `priozar` for work items; full test suite green before each push.

## Review Focus

- Client starts the server in `/` or a non-directory: clear error on stderr.
- Project not attached: every tool says to run `project_attach`.
- A text value such as `--project /etc`: rejected, nothing runs.
- A command that prints to the console directly would corrupt the protocol.
- A quality gate longer than the client's tool timeout: description says so.

---

### Task 1: Let tools declare that they change files

**Files:** Modify `packages/mcp/src/tools.ts`, `server.ts`, `standard.ts`,
`index.ts`; Test `packages/mcp/test/server.test.ts`.

**Interfaces:** Produces `ToolDefinition.writes?: boolean` and
`createStandardServer({ projectTools?: ToolDefinition[] })`, which gives tier
`local`.

- [ ] Test: a tool with `writes: true` lists `readOnlyHint === false`; one
      without lists `true`. Run, expect FAIL.
- [ ] Implement; replace the "cannot opt out" comment. Run, expect PASS; the
      hosted tool list test stays unchanged.
- [ ] Commit.

### Task 2: The 13 project tools

**Files:** Create `src/mcp/run.ts`, `src/mcp/tools.ts`; Test
`tests/unit/mcp-tools.test.ts`.

**Interfaces:**
`runPriozar(projectDirectory: string, args: string[]): Promise<string>` and
`createProjectTools(projectDirectory: string): ToolDefinition[]`.

- [ ] Tests, against a temporary directory:
  - names equal the 13 in the spec; `writes` matches its "Changes files" column;
  - attach → add_work (feature, phase, task) → start_work → check_path →
    record_decision → finish_work succeeds, and status shows it completed;
  - a value starting `--` is rejected and state is unchanged;
  - `check_path` with `../x` is rejected;
  - a tool before attach returns text naming `project_attach`;
  - nothing is written to `process.stdout` during the sequence.
- [ ] Run, expect FAIL. Implement. Run, expect PASS.
- [ ] Commit.

### Task 3: The `mcp` command and packaging

**Files:** Create `src/mcp/serve.ts`; Modify `src/cli/index.ts`,
`apps/core-cli/src/router.ts`, `help.ts`, `tsup.config.ts`, `package.json`,
`pnpm-lock.yaml`, `packages/mcp/src/content.ts` (bundle location); Test
`tests/unit/mcp-serve.test.ts`.

**Interfaces:** `serveMcp(args: readonly string[], startDirectory: string): Promise<ExitCode>`.

- [ ] Test: spawn `node bin/priozar.js mcp --project <tmp>`, initialize over
      stdio, list tools (13 project tools plus content tools), call
      `project_status`. A missing directory exits non-zero with stderr only. Run,
      expect FAIL.
- [ ] Implement; `mcp` must not reach the agent launcher.
- [ ] Verify the packed package: `npm pack`, install in an empty directory,
      run the same handshake. Expected: tools listed, content tools answer.
- [ ] Commit.

### Task 4: Website, docs and changelog

**Files:** Modify `apps/website/src/data/clients.ts`, `site.ts`, its tests,
`docs/PRIOZAR_CLI_REFERENCE.md`, `docs/QUICKSTART.md`, `README.md`,
`packages/mcp/README.md`, `CHANGELOG.md`, `packages/mcp/content/bundle.json`
(regenerated).

- [ ] Test: Claude and Grok Build show the local command first and the hosted
      address second; Antigravity shows a local `command`/`args` entry; ChatGPT
      stays hosted only. Run, expect FAIL.
- [ ] Implement, regenerate the content bundle, run the full suite.
- [ ] Commit, then push `dev` once the owner agrees.

Until 0.26.0 is on npm the `npx` command fails; the release publishes before
`priozar.sh` goes live.
