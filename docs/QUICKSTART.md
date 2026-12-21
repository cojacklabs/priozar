# Priozar Quickstart

Get from an idea to one validated, resumable work item in a few minutes. For
the broader documentation map, start at [`docs/README.md`](README.md).

## Choose a setup

You need only one of these.

|                                      | Full setup: the CLI                          | No install: the MCP server                                 |
| ------------------------------------ | -------------------------------------------- | ---------------------------------------------------------- |
| You run                              | `npm install --global @cojacklabs/priozar`   | `claude mcp add priozar -- npx -y @cojacklabs/priozar mcp` |
| Best for                             | Coding agents that can run terminal commands | Trying Priozar, or apps that cannot run commands           |
| Tracks plans, tasks and decisions    | Yes                                          | Yes                                                        |
| Blocks edits outside the active task | Claude Code only                             | No                                                         |

There is also a hosted MCP address, `https://mcp.priozar.sh/mcp`, for framework
help. It cannot see your files or remember your project, so it does not track
anything.

## Full setup: install the CLI

A global install gives all your projects one CLI and one update path. Use a
local dev dependency for a CI runner or container without a persistent global install.

<div class="panel install-options">
<h3 class="prompt">$ install the Priozar CLI</h3>

<div class="client muted">

### npm

Install globally

```bash
npm install --global @cojacklabs/priozar
```

Install as a local dev dependency

```bash
npm install --save-dev @cojacklabs/priozar
```

</div>

<div class="client muted">

### yarn

Install globally (Yarn 1 only)

```bash
yarn global add @cojacklabs/priozar
```

Install as a local dev dependency

```bash
yarn add --dev @cojacklabs/priozar
```

</div>

<div class="client muted">

### pnpm

Install globally

```bash
pnpm add --global @cojacklabs/priozar
```

Install as a local dev dependency

```bash
pnpm add --save-dev @cojacklabs/priozar
```

</div>

<div class="client muted">

### bun

Install globally

```bash
bun add --global @cojacklabs/priozar
```

Install as a local dev dependency

```bash
bun add --dev @cojacklabs/priozar
```

</div>

</div>

Every command below assumes a global install (bare `priozar`). Prefix each
one with `npx` instead if you installed locally.

## No install: add the MCP server

```bash
claude mcp add priozar -- npx -y @cojacklabs/priozar mcp
```

Run it from your project folder, then ask your agent to attach the project. See
the [CLI reference](PRIOZAR_CLI_REFERENCE.md#local-mcp-server). The rest of this
page covers the CLI.

## Tell your agent to keep track

Add this to `CLAUDE.md`, `AGENTS.md` or your tool's instruction file:

```markdown
## Progress tracking

Track this project with Priozar.

- At the start of a session, check the project status, then run `priozar upgrade` and offer the user any required actions.
- Before editing files, add a task and start it.
- Record each decision and why it was made.
- Before finishing, run the quality gate, then finish the task.
- If you stop partway, pause the task and say why.
```

## New project

```bash
priozar attach "$PWD"
priozar doctor
```

`attach` initializes `.priozar/` (including its `config.json`) and registers
the project in the global workspace in one step, so it appears in
`priozar projects list`. `doctor` verifies the installation is healthy
before you start work. Use plain `priozar init` instead only when you
deliberately want a local-only install with no global registry entry (for
example, a disposable CI container) — `init` alone does not register the
project globally.

To block edits outside the active task in Claude Code, run this in your project.
It then reports that no work is active yet, which is expected until you start a
task:

```bash
priozar check --install --agent claude
```

For Codex, Cursor, Gemini or Grok, use `codex`, `cursor`, `gemini` or `grok` in
place of `claude`. They get written instructions, without blocking.

## Existing project on a new machine or with a new agent

```bash
priozar version
priozar --project "$PWD" doctor
priozar --project "$PWD" bootstrap status
priozar --project "$PWD" recap
```

Then read `docs/PRIOZAR_CLI_REFERENCE.md` for the complete current command
surface, and `AGENTS.md` when present. See README's "Give This Prompt to Any
Coding Agent" section for the canonical onboarding prompt.

If work is active, run `priozar --project "$PWD" context --explain` before
editing. If no work is active, capture the request as intent or create scoped
work instead of relying on the current chat as the plan.

## Assess an idea before coding

Inspect the runtime schema, create a project-contained JSON file, and assess
the intent:

```bash
priozar intent assess --schema
priozar intent assess product-idea.json --kind planning
```

The assessment recommends deterministic workflow stages. Use `research`,
`design`, `planning`, and `workflow` when the idea needs evidence, UI/UX
contracts, generated planning artifacts, or formal approvals before it becomes
an implementation task.

## Add and run work

```bash
priozar add feature --name "Payments" --description "Add payment support"
priozar add phase --feature <feature-id> --name "Checkout" --description "Implement checkout"
priozar add task --phase <phase-id> --name "Create checkout" --description "..." --include "src/**"
priozar start task <task-id>
priozar context --explain
priozar check --path src/checkout.ts
priozar gate check
priozar decide --statement "..." --reasoning "..." --consequence "..." --scope checkout --keyword payments --work <task-id> --kind feature-note
priozar done
```

`start` opens a session scoped to the task's declared file patterns.
`context --explain` compiles a build packet for the active work and explains
what was included or excluded and why. `done` requires at least one decision
linked to the active work item — pass `priozar done --no-decision "<reason>"`
to bypass for trivial work; the reason is itself recorded as an auditable
decision.

## Query project memory

```bash
priozar why --query checkout
priozar why --history
priozar recap
```

`why` searches recorded decision rationale. `recap` summarizes current work
and session state — the fastest way to answer "what's next" at the start of
a session.

For a handoff to another agent, also preserve validation, risks, open questions,
changed files, and one next action. Use structured handoffs rather than copying
the raw transcript; see [`CROSS_AGENT_HANDOFFS.md`](CROSS_AGENT_HANDOFFS.md).

## Continue the loop

After one item completes:

```bash
priozar recap
priozar strategy list --decision next
priozar orchestrate ready
priozar trace impact <artifact>
```

Not every project uses orchestration or traceability. These commands make the
next step explicit when the project grows beyond a linear task list.

## Keep the installation current

```bash
priozar update
```

Resolves the version currently published on npm, installs it, and uses
`--global` automatically when the running installation is global.

## Learn more

- `docs/PRIOZAR_CLI_REFERENCE.md` — the complete, currently maintained
  command surface across every domain (memory, strategy, learning, design,
  governance, orchestration, and more).
- `docs/PRIOZAR_AGENT_SETUP_GUIDE.md` — the complete safe setup procedure
  for assigning an agent to a project.
- `docs/BOOTSTRAP_PIPELINE.md` — the end-to-end bootstrap-to-release flow.
- `README.md` — project overview, multi-agent orchestration, and the
  canonical onboarding prompt.
- `docs/README.md` — current documentation map and historical-material policy.
