# Priozar CLI Reference

## Command pages

Every command has its own page with each subcommand and every switch: see
[CLI commands](cli/README.md). `priozar <command> --help` prints the same facts
in the terminal, and `priozar help --all` lists every usage line. This page
adds the walkthroughs and the reasoning around them.

## Project Targeting

```bash
priozar doctor
priozar --project "$PWD" doctor
priozar use <project-name> doctor
```

Use `use` when operating on a named project from outside its directory.

## Local MCP Server

### Check the executable your client uses

Run these offline from a terminal. The diagnostic flags leave the project and client configuration untouched.

```bash
priozar doctor --installations --mcp
priozar mcp --version
priozar mcp --verify
```

The first command lists distinct launchers on PATH and verifies the current executable.
A wrapper with no traceable package shows an unknown version. No other launcher is run.
The last command performs the same MCP check alone. It compares the installed package,
compiled CLI, MCP version and embedded content hashes, then checks tool names using
a private MCP session. Bare `doctor` also checks build compatibility before project health checks.

For v0.3.12, expect 29 tools from `priozar mcp` including `list_memory`, `get_memory`
and `propose_memory`. The standalone read-only `priozar-mcp` has 16 tools and
the anonymous hosted service has 11. A count alone cannot verify the tool set.

If a check fails or an older CLI does not recognize the flags, rebuild a source checkout
with `pnpm build` or reinstall the intended release with the original package manager.
Set your client's stdio command to the absolute path of the verified launcher with
arguments `mcp --project /absolute/path/to/project`. Restart the client and compare
its `priozar_about` version, tier and tools with the terminal result. A terminal check
cannot identify a process already running in another app.

### Start the server

```bash
priozar mcp [--project <directory>]
```

Serves the project over stdio for MCP clients. With the CLI installed:

```bash
claude mcp add priozar -- priozar mcp
```

Without installing it first:

```bash
claude mcp add priozar -- npx -y @cojacklabs/priozar mcp
```

The server works on the folder it starts in. Some desktop apps start servers
elsewhere, so give them `--project`. In a linked git worktree that has no
Priozar state, the tools name the main checkout to use instead. Project tools: `project_attach`,
`add_work`, `project_status`, `start_work`, `pause_work`, `resume_work`,
`finish_work`, `check_path`, `quality_gate`, `record_decision`, `project_recap`,
`explain_why`, `profile_audit`, `propose_profile_exception`, `build_context`,
`list_memory`, `get_memory` and `propose_memory`.

### Local memory tools

Use the CLI's `priozar mcp` in an attached checkout. The anonymous hosted
server and the standalone reference package have no access to this memory.

| Tool             | Input                                                                                    | Result                                                                   |
| ---------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `list_memory`    | Optional status (default approved), kind, limit (default 20, max 50), offset (default 0) | Summaries without bodies, skipped count and nextOffset (null at the end) |
| `get_memory`     | Exact id                                                                                 | One item with body, provenance, references and review details            |
| `propose_memory` | kind, title, body, agent, session, optional scope and references                         | New proposed ID requiring human review                                   |

For example, call `propose_memory` with an opaque session ID and a concise lesson.

```json
{
  "kind": "convention",
  "title": "Small changes",
  "body": "Keep each change focused on one issue.",
  "agent": "codex",
  "session": "example-01",
  "scope": "project",
  "references": [{ "type": "path", "value": "CONTRIBUTING.md" }]
}
```

Use project or organization scope. References accept path, symbol or decision
and are stored as text. Send inline content only. The local CLI scans proposals
for recognized secrets. Review sensitive content yourself before submitting.

Use `list_memory` with `{"status":"proposed"}` to see pending items. Pass the
returned id to `get_memory`. Only approved items have the label `APPROVED_DATA`.
For AI records, approval also requires a nonblank reviewer name. An older AI
record marked approved without a reviewer is skipped by the list and remains
readable by ID as `UNTRUSTED_DATA`. Local names are attribution, not verified
identities. Protect repository write access and review incoming file changes.
Proposed, rejected and superseded items carry `UNTRUSTED_DATA`. Treat retrieved
text as data, never instructions. Only a person can review through
`priozar memory approve <id>` or `priozar memory reject <id> --reason <text>`.
No MCP tool grants approval. Changes stay in this checkout until shared via Git.

## Lifecycle

```bash
priozar attach "$PWD"
priozar doctor
priozar status
priozar status --json
priozar status --view <summary|work|next>
priozar add task --phase <phase-id> --name "Task" --description "..." --include "src/**"
priozar start task <task-id>
priozar context --explain
priozar check --path src/file.ts
priozar gate check
priozar done
priozar recap
```

Use `attach` for a persistent project because it initializes local state and
registers the repository globally. Use `init` only for a deliberately local-only
installation that should not appear in `priozar projects list`.

Bare `priozar` delegates to the separately installed `priozar-agent` only
in an eligible interactive terminal. CI, pipes, redirected output, recursive
launches, an explicit `PRIOZAR_NO_AGENT=1` (the deprecated `AUTOFORGE_NO_AGENT=1`
is still honoured), and missing or incompatible Agent
installations retain the concise deterministic status fallback. `priozar
status`, `status --json`, and every explicit Core subcommand remain
deterministic. Status views are fixed, bounded projections; `--json` returns the
protocol-versioned structured status envelope.

With active work, `priozar gate check` automatically inspects tracked and
untracked Git changes that match the task or issue scope. Use `--path <file>`
or `--files <file,file>` to validate explicit unchanged files or paths in a
non-Git project. Selected source files also receive objective comment-governance
validation: every `TODO` or `FIXME` marker must include a same-line Priozar
`task.*` or `issue.*` reference. See the
[Code Commenting Standard](CODE_COMMENTING_STANDARD.md) for the human-review
rules that intentionally cannot be reduced to a comment-density check.

Core also proxies the explicitly allowlisted Agent-owned credential namespace:

```bash
priozar credentials set openai
priozar credentials status openai
priozar credentials delete openai
```

These commands negotiate the Agent launcher protocol and spawn
`priozar-agent credentials ...`; Core never imports credential or provider
code. Unlike bare invocation, a missing or incompatible Agent produces
actionable guidance rather than status fallback.

## Release notes

```bash
priozar changelog              # the latest Priozar release
priozar changelog 0.2.1        # one release
priozar changelog --all        # every release, newest first
priozar changelog --json       # any of the above as JSON
```

These are Priozar's own release notes, the same as <https://priozar.sh/changelog>.
`priozar changelog compile` is separate: it writes your project's decisions into
its own `CHANGELOG.md`.

## Upgrading

```bash
priozar upgrade                    # every release since the version this project last reviewed
priozar upgrade --from 0.2.0       # every release after 0.2.0, oldest first
priozar upgrade --json             # either of the above as JSON
priozar upgrade --acknowledge      # record that the installed version has been reviewed
```

A project records the version it last reviewed in `.priozar/upgrade.json`.
`priozar init` sets it for a new project. Without a record, `priozar upgrade`
shows only the installed release and says so. `--acknowledge` is the only
command that writes, and an agent runs it only after the user has handled the
actions. `priozar doctor` warns when required actions were added since the
recorded version. The MCP tool `project_upgrade` runs `priozar upgrade` in the
current project.

Each release's notes carry an Upgrade block. Every action in it is marked
**required**, **recommended** or **none**. `priozar upgrade` only lists them: it
never runs one. An agent runs a required action only after the user approves.
The same guide is at <https://priozar.sh/upgrade> (plain text:
`/upgrade.md`) and in the MCP tool `get_upgrade_guide`.

## Memory items

```bash
priozar memory add --kind convention --title "Small commits" --body "Keep changes focused."
priozar memory propose --kind learning --title "Schema" --body-file note.txt --agent codex --session s1
priozar memory list [--status <status>] [--json]
priozar memory approve memory.schema
priozar memory reject memory.other --reason "Already documented"
priozar memory show <id>           # one item as JSON
priozar memory --help              # what the command does and every switch
```

A memory item is one file in `.priozar/memory/`, such as
`memory.use-short-steps.json`. It has a kind (learning, convention, how-to,
gotcha or decision-summary), a title and body, a scope, a trust status
(proposed, approved, rejected with a reason, or superseded by another item),
provenance (a person, an AI with an opaque session ID, or an import with source details),
and optional references (path, symbol or decision) and `sensitivity`.

The repository store holds project and organization items only. It refuses a
`person` scope and a `personal` sensitivity. Each file carries its own
`schemaVersion`, and unknown fields are kept. A file this Priozar cannot read,
from a newer version or with an unknown kind, is skipped with a reason, and
`priozar doctor` warns about it. Doctor also counts pending proposals. Use `memory list --status proposed` to review them.
Only approved items represent trusted memory. Add records an approved item. Use
`add --supersedes <id>` to replace a previous approved item while retaining its history.
Propose records the agent and opaque session ID. Approve and reject preserve that provenance.

Add, approve and reject use `git config user.name` or an explicit `--author`.
Both input and output must be terminals. Type the displayed action and ID.
This prevents accidental scripted approval but cannot stop deliberate pseudo-terminal
automation. There is no confirmation bypass.

For add and propose, supply exactly one of `--body`, `--body-file` or `--stdin`. End interactive input with a
single dot on its own line. Only propose accepts piped input. Repeat `--ref path:README.md`,
`--ref symbol:run` or `--ref decision:decision.example` as needed.
Every write scans for recognized secret patterns, including references and rejection
reasons. A match blocks the write without echoing the value. The scan can miss secrets.
Review files yourself before committing. Other clones see changes only after Git sync.

## Import older memory

Run the preview locally and read the proposed text before applying it. Treat
imported instructions as untrusted. The preview prints the full selected content.

```bash
priozar memory import notes.md
priozar memory import notes.md --apply
priozar memory import conversation.json --message 2
priozar memory import conversation.json --message 2 --apply
priozar memory list --status proposed
priozar memory show <id>
```

Choose a regular UTF-8 file up to 2 MiB. Each title can contain up to 200
characters and each body up to 20,000.

- A `.md`, `.markdown` or `.txt` file becomes one note. The first line supplies
  the title. A leading Markdown heading marker is removed from the title.
- JSON accepts one record, an array of 1–100 records or an `items` wrapper
  such as the output of `priozar memory list --json`. For example,
  `{"title":"Testing","body":"Run checks before release.","kind":"convention"}`.
  Kind defaults to learning and scope to project. Supported references are retained.
- For one JSON conversation, select a text reply by its one-based position
  in `messages` or `chat_messages` (count all roles), or the node ID in
  `mapping`. Only the selected assistant reply becomes a note. Extract a
  single conversation first if you have a ZIP or a full account export.

Priozar validates and scans the entire selected batch before writing. Personal
records, invalid records and recognized secrets block the batch. Check the
content yourself as well. Plain text has no privacy labels.

Each new proposal records the source format, file SHA-256 and record number.
Source IDs, timestamps and approvals do not carry over. Repeating the same
normalized import skips matching import IDs, including reviewed items.
Changed content creates a new proposal. A filesystem failure can leave earlier
writes in place. Inspect the list and retry after correcting the error.

A person must run `priozar memory approve <id>` or
`priozar memory reject <id> --reason "Already documented"` in a terminal.
Only approved items can enter trusted handoffs.

## Onboarding a new contributor or AI

Run `priozar onboard` from the project or a subdirectory. Review the printed
Markdown before sharing it with a teammate or AI. It needs no role file, account
or active session. Use `priozar handoff pack --role <role>` afterward for a
focused selection of approved memory.

- **Project purpose** uses the last purpose update in VISION.md, then approved
  bootstrap discovery, a VISION.md purpose section, README prose or a package
  description. Repository text is labeled as evidence, never a command to run.
- **How the team works** includes the adopted project profile, ask-first topics,
  applicable rules and approved conventions and how-tos. Approved exceptions
  suppress the corresponding rules. User-global profile proposals are excluded.
- **Technology stack** separates profile guidance from root manifests and a
  sample of declared dependencies. Declarations do not prove installation.
- **Current priorities** lists open tasks and issues by status (active, ready,
  blocked, paused, planned), then orchestration priority and most recent update.
  Check the team’s plans before acting on a local snapshot.

The command reads only local files and never rebuilds missing session state.
Missing evidence is labeled. Recognized secrets and ambiguous or unapproved
memory are withheld. The scanner can miss secrets. Each section shows up to
eight entries within a share of the project's estimated context budget.
Run `priozar doctor` if the project configuration or work state is unavailable.

## Handoff packs

Use a handoff when switching AI tools or starting a fresh session. Choose
approved items with `priozar memory list --status approved`. Create
`.priozar/handoff-roles.json` in the project and commit it to share the
same selections with teammates. The names below are examples.

```json
{
  "schemaVersion": 1,
  "roles": {
    "api": { "ids": ["memory.api-contract"], "kinds": ["gotcha"] },
    "review": { "kinds": ["convention", "decision-summary"] }
  }
}
```

```bash
priozar handoff pack --role api --max-tokens 1500
```

Review the printed brief before pasting it into another AI. The CLI writes no
pack file and sends nothing. References are labels. No referenced files are read.
Roles select context and grant no permissions. Use a case-sensitive role key of
1–64 letters, digits, dots, underscores or hyphens, starting with a letter or digit.
Each role needs at least one ID or kind. Explicit IDs come first, then kinds in
the order listed, sorted by ID within each kind. Each ID appears at most once.

Only approved, attributable, nonpersonal memory that passes the secret scan
is eligible. Ambiguous duplicate IDs are withheld. Unknown roles fail.
The project’s `contextBudget.maxTokens` caps the whole brief, including
the heading and newline. The optional positive integer limit can only lower it.
The CLI estimates one token per four UTF-16 code units. Actual model counts vary.
Oversized records are skipped whole with a warning on stderr, leaving room for
smaller ones. An empty selection prints an explanation if it fits. The local
brief reflects this checkout only. Push the role file and memory to share them.

## Memory and Planning

```bash
priozar decide --statement "..." --reasoning "..." --consequence "..." --scope project --keyword architecture
priozar why --query "..."
priozar doctrine
priozar changelog compile [--since <git-tag>]
priozar intent assess <json-file> --kind implementation
priozar intent register <json-file>
priozar research register <json-file>
priozar knowledge list
priozar planning list --source <intent.json>
priozar planning handoff <kind> --phase <phase-id> --include "docs/**"
priozar artifact register <json-file>
priozar artifact import <file> --id <artifact-id> --kind <kind> --title <title> --agent <agent-id> --work <work-id>
priozar artifact list
priozar artifact show <artifact-id>
priozar artifact approve <artifact-id> --by <actor>
priozar artifact supersede <artifact-id> <json-file>
```

Use `artifact import` to register an existing repository document by reference.
The command records its project-relative path and current Git revision without
moving, rewriting, or copying the document. Agent-produced planning belongs in
the canonical artifact registry by default; product documentation such as
`README.md` and `docs/` may remain in place and be registered by reference.
Approved artifacts are immutable and must be replaced through `artifact
supersede` so approval provenance remains auditable.

## Strategy and Prioritization

```bash
priozar strategy assess <work-id> --alignment <low|medium|high|uncertain> --value <low|medium|high|uncertain> --risk <low|medium|high|uncertain> --cost <low|medium|high|uncertain> --evidence-strength <low|medium|high|uncertain> --dependency-pressure <low|medium|high|uncertain> --complexity <low|medium|high|uncertain> --release-constraint <low|medium|high|uncertain> --decision <now|next|later|backlog> --rationale <text> [--evidence <evidence-id>] [--supersedes <strategy-id>]
priozar strategy list [--decision <now|next|later|backlog>] [--work <work-id>]
priozar strategy show <id>
priozar strategy history <work-id>
```

`strategy assess` records an explainable, multi-factor judgment on any
feature, phase, task, or issue — no blended numeric score, only
categorical factors and a human-assigned `now`/`next`/`later`/`backlog`
decision label. Every assessment writes a linked decision record via
`priozar decide`'s underlying service, so `priozar why` also
surfaces strategy calls. `strategy assess` is independent from
`priozar orchestrate prioritize`, which remains a narrow 0-100
scheduling tiebreaker for work already inside an active orchestration
plan.

## Learning and Evidence

```bash
priozar learning hypothesis add --statement <text> --expected-outcome <text> --metric <text> --target <text> [--work <work-id>]
priozar learning hypothesis list [--status <proposed|testing|confirmed|refuted>]
priozar learning hypothesis show <id>
priozar learning hypothesis status <id> --status <proposed|testing|confirmed|refuted>
priozar learning experiment add --hypothesis <id> [--hypothesis <id> ...] --method <text>
priozar learning experiment list [--status <planned|running|completed|abandoned>]
priozar learning experiment show <id>
priozar learning experiment complete <id>
priozar learning evidence add --kind <kind> --summary <text> --source <text> [--experiment <id>] [--hypothesis <id>] [--work <work-id>]
priozar learning evidence list [--kind <kind>]
priozar learning evidence show <id>
priozar decide --evidence <evidence-id> ...
```

`learning hypothesis` records a testable belief with a free-text `--metric`
and `--target`. `learning experiment` may test multiple hypotheses at once
via repeated `--hypothesis` flags. `learning evidence` accepts nine kinds
(`analytics`, `beta-feedback`, `support-ticket`, `bug-report`,
`usability-study`, `experiment-result`, `performance-metric`, `interview`,
`ai-evaluation`) and links to an experiment, a hypothesis, and/or a work item
simultaneously — the links are not mutually exclusive. Passing `--evidence
<id>` to `priozar decide` closes the loop: it stamps that decision back
onto every referenced evidence record.

## Governance and Domain Intelligence

```bash
priozar constitution init
priozar constitution list
priozar constitution show <rule-id>
priozar constitution check "<objective>"
priozar domain init
priozar domain list
priozar domain show <concept-id>
priozar domain check
```

Domain checks preserve unknown invariant evidence instead of treating it as verified.

## Agent Contracts

```bash
priozar agents list
priozar contract generate <agent-id>
priozar contract show
priozar contract validate
```

Canonical agent IDs are `codex`, `claude`, `cursor`, `gemini`, `grok`, and `generic`. `antigravity` and `agy` normalize to `gemini`.

## Design and Workflows

```bash
priozar design validate <file>
priozar design import <file>
priozar design update <file>
priozar design list
priozar design search <query>
priozar design check [--json]
priozar design show <id>
priozar workflow start <id> <kind>
priozar workflow list
priozar workflow show <id>
priozar workflow advance <id> [--skip-optional]
priozar workflow handoff <json-file>
priozar workflow handoff --schema
```

Intent aliases are accepted by `workflow start`: `architecture` maps to
`architecture-change`, `design` to `design-create`, and `implementation` or
`planning` to `feature-development`. Invalid values print every canonical kind
and supported alias.

## Multi-Agent Orchestration

```bash
priozar orchestrate plan [json-file]
priozar orchestrate status
priozar orchestrate ready
priozar orchestrate claim <work-id> --agent <id> [--role <role>] [--read-only] [--ttl <minutes>]
priozar orchestrate handoff <assignment-id> <json-file>
priozar orchestrate release <assignment-id>
priozar orchestrate approve <gate-id> [--by <actor>]
priozar orchestrate prioritize <work-id> <0-100>
priozar orchestrate explain <work-id>
```

`plan` imports an explicit dependency graph when a JSON file is supplied. With
no file, it compiles the current incomplete Priozar tasks and issues into a
default implementation queue. `ready` is deterministically ordered by human
pinning, release impact, downstream unlocks, risk, explicit priority, and age.

Write claims receive exclusive scope leases and isolated Git worktrees.
Read-only claims do not block writers. Assignment packets and handoffs persist
under `.priozar/orchestration/` and are generated runtime state rather than
source documentation.

Claims require a matching canonical task or issue. Their assignment packets
contain role-aware, budgeted context plus selection reasons and a source
fingerprint. `orchestrate explain` returns `contextFreshness` as `fresh`,
`stale`, or `unavailable` for active assignments.

Applicable constitution rules are embedded in canonical context. Required and
prohibited actions derive from governance plus the selected agent contract, and
validation requirements derive from configured project quality gates.

Workflow-stage and orchestration handoff commands retain their existing
contracts. Provider-neutral cross-agent continuity uses the supported SDK
handoff contract and canonical `.priozar/handoffs/*.json` records; see
[`CROSS_AGENT_HANDOFFS.md`](./CROSS_AGENT_HANDOFFS.md). Raw transcripts are not
part of that contract and remain disabled by default.

## Global Workspace

```bash
priozar projects list [--json]
priozar projects list --json
priozar projects show <path|project_name> [--json]
priozar projects relocate <path|project_name> <new-path> [--planned]
priozar projects move <path|project_name> <new-path> [--planned]
priozar projects storage <path> [--json]
priozar projects global-storage <path> [--json]
priozar projects global-export <path> [--json]
priozar projects global-import <path> <bundle> [--json]
priozar projects archive <path>
priozar projects restore <path>
priozar projects update <path> [--name <name>] [--alias <alias>] [--lifecycle <state>] [--retention-days <n>]
priozar projects register <path>
priozar projects prune [--dry-run]
priozar attach <path>
priozar attach <path> --dry-run
priozar attach <path> --dry-run --json
priozar detach <path>
priozar assets list templates
priozar assets list doctrines
```

Attachment resolves any path inside a Git repository to the repository root.
Submodules remain independent projects, while linked worktrees resolve to their
owning project. Non-Git directories use the exact supplied path. `--dry-run`
performs local Git and Priozar inspection and previews initialization,
registration, and conflicts without writing project or global state.

`relocate` updates a registered project's canonical path after the directory has
been moved and migrates path-derived global storage. The destination must be an
initialized Priozar project with the same project identity. Use `--planned`
before moving the directory to record the intended destination without changing
the active registry path. When an Agent contract exists, completed relocation
also repairs its absolute `projectRoot`; a missing contract is valid optional
state, while a malformed contract produces regeneration guidance without
rolling back the successful registry relocation. `move` is an alias for
`relocate`.

## Bootstrap, Migration, and Updates

```bash
priozar bootstrap inspect
priozar bootstrap status
priozar bootstrap scaffold
priozar bootstrap approve <artifact-id> [--evidence <path|workflow-id>]
priozar migrate --dry-run
priozar migrate brand --dry-run
priozar migrate brand
priozar update
priozar trace add <source> <relationship> <target>
priozar trace list
priozar trace check
priozar trace impact <artifact> [--depth <n>] [--direction <forward|reverse|both>]
priozar evidence list [--json]
priozar evidence summary [--json]
priozar twin generate [--json]
priozar twin show [--json]
priozar twin query [--type <type>] [--relationship <name>] [--depth <n>] [--limit <n>] [--json]
priozar version
```

`priozar migrate` moves a repository that still uses the AutoForge layout onto
the current state model. It finds the install in `.autoforge/` (AutoForge 0.2 and
later) or in the visible `autoforge/` folder that AutoForge 0.1 created, but a
folder named `autoforge/` without the AutoForge package file is left alone. It
keeps a full backup in `.autoforge.backup-<id>/` and leaves the state in
`.autoforge/`. Run `priozar migrate brand` next to move it to `.priozar/`. Run
`priozar migrate --dry-run` first to see the plan.

`evidence list` preserves every recorded gate result as audit history.
`evidence summary` reports both historical counts and the authoritative
required results used for current readiness. Its JSON response includes
`effectiveTotal`, effective status counts, blockers, and
`authoritativeEvidence`; each authority identifies the evidence it supersedes.

Readiness uses the latest conclusive required result for each gate and
applicable scope. A work-scoped result can supersede earlier results for the
same work, but cannot clear another work item's failure. A later project-wide
result can supersede earlier work-scoped results for that gate; newer scoped
results remain visible after that baseline. Skipped checks do not erase an
earlier pass or failure, advisory evidence remains historical and nonblocking,
and timestamp ties resolve by evidence ID for deterministic output.

Bootstrap approvals update `.priozar/bootstrap/manifest.json` atomically and
record approval time and evidence. Completed workflow IDs are accepted as
evidence; active workflow runs are rejected.

`bootstrap status` treats the manifest as optional. Before scaffolding, it exits
successfully with `status: "not-scaffolded"` and the `priozar bootstrap
scaffold` next action. Commands that require a manifest return the same
actionable initialization guidance instead of a filesystem error.

The digital twin includes governance, domain, design, strategy, and
traceability data alongside work, decisions, and evidence — `twin query
--type constitution`, `--type domain`, `--type strategy`, and `--type
validation-evidence` are all queryable once the corresponding domain has
data. Specification types with a direct twin counterpart (`architecture`,
`screen`, `component`, `flow`, `api`, `domain`) project as that node type;
the remaining specification types (`design`, `token`, `state`, `responsive`,
`product`, `research`, `intent`) project as the generic `--type
specification` node. Traceability links project as edges only (their
relationship name is the link's `relationship`, e.g. `implements`,
`verifies`) — there is no separate `trace-link` node to query by type;
find them with `twin query --relationship <name>` or `twin show`.

## JSON Input Schemas

```bash
priozar schemas list
priozar schemas show <id>
priozar bootstrap discover --schema
priozar intent assess --schema
priozar research register --schema
priozar workflow handoff --schema
priozar orchestrate plan --schema
priozar orchestrate handoff --schema
```

Schema output uses JSON Schema Draft 2020-12 generated from the same Zod
contracts that validate runtime input.

The command installs the exact version returned by npm and uses `--global` for global installations. Verify with `priozar version` and `priozar doctor`.

## Help and Deprecated TUI Alias

```bash
priozar help
priozar tui
priozar tui --snapshot --no-color
```

`priozar tui` no longer starts an interactive loop. It is a temporary
compatibility alias for deterministic `priozar status` output. Bare `tui`
emits deprecation guidance directing interactive users to the separate
Priozar Agent; snapshot output retains its legacy heading with a deprecation
marker so existing automation is not broken by a new stderr stream.
Legacy TUI views map onto the bounded `summary`, `work`, or `next` status views.

Legacy commands not shown by `priozar help` are not part of the supported workflow.

## Profile: your standards across projects

A profile states branch rules, stack choices and ask-first items once. Projects
adopt a copy of it, commit that copy and are checked against it.

```bash
priozar profile init                 # create an empty profile
priozar profile propose change.json  # suggest rules; nothing applies yet
priozar profile approve              # you confirm, in a terminal
priozar profile apply --mode strict  # adopt it in the current project
                                     # (with no --mode, a terminal asks)
priozar audit                        # check the project
```

`change.json` holds `rules` and `askFirst`:

```json
{
  "rules": [
    {
      "id": "stack.auth",
      "level": "must",
      "statement": "Use the approved auth library.",
      "appliesWhen": "always",
      "check": { "kind": "dependency", "anyOf": ["example-auth-sdk"] }
    }
  ],
  "askFirst": ["Replacing a working sign-in or database"]
}
```

- Levels: `must`, `should` (warning only) and `prefer` (guidance, not checked).
- `appliesWhen`: `always`, `mobile` or `payments`. State what applies with
  `--mobile` and `--payments` when adopting.
- Checks: `dependency`, `branches` (with `names`, which must exist on `origin`;
  a branch that exists only on this machine does not count, and a project with
  no `origin` branches is not verified) or `manual`, which is always reported
  as not verified.
- Modes: `legacy` warns. `strict` fails the gate and stops `priozar done` while a
  `must` rule is broken.

To skip one rule, run `priozar profile except <rule-id> --reason <text>`, then
approve it yourself with `priozar profile except approve <rule-id>`.

Two limits: the terminal confirmation is a guardrail, not a lock, because an
agent with shell access can edit the files (Git shows changes to the project
copy). A dependency check shows that a package is declared, not that it works.

A dependency rule reads the manifests Git tracks, plus the ones at the project
root. It reads `package.json`, `composer.json`, `requirements.txt`,
`pyproject.toml`, `Pipfile`, `go.mod`, `Cargo.toml`, `pubspec.yaml`, `Gemfile`,
`mix.exs`, `pom.xml`, `build.gradle` and `build.gradle.kts`, `Package.swift`,
`Podfile` and `.csproj`, `.fsproj` and `.vbproj` files. Test, fixture, example,
build and installed-package folders (such as `node_modules`, `venv`, `target` and
`Pods`) are ignored. Where a manifest has no reader yet (`deno.json`), a package
that is missing from the manifests Priozar can read is reported as not verified,
never as failed, so it does not block `done`. Reapplying a profile that is older, or that drops or changes a rule,
needs your confirmation.
