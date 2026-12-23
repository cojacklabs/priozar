# Changelog

All notable changes to this project will be documented in this file.

> **Note:** Entries between 0.7.0 and 0.21.0 were tracked in
> `docs/planning/<version>/` release-readiness and validation documents
> rather than in this file. See those directories and git tags
> (`v0.7.0`–`v0.21.0`) for that history.

<!-- autoforge:changelog:start -->
<!-- autoforge:changelog:end -->

## [Unreleased]

## [0.4.0] - 2026-12-23

**Standalone downloads** — Install Priozar without npm.

### Added

- A single executable for macOS, Linux and Windows on the GitHub Release, with install scripts that check SHA-256 sums. It needs Git, not Node.js. The executables are not code-signed yet.
- Protocol types and rules for cloud memory: an approved version stays readable while one proposed change waits for review. Cloud memory is not usable yet: no service offers it and nothing is collected.

### Changed

- The minimum `zod` version is 4.6.6, which fixes a memory exhaustion flaw. It also requires seconds in timestamps: a hand-edited `2026-01-01T10:00Z` is now rejected, and `2026-01-01T10:00:00Z` is accepted.
- `priozar update` and `priozar doctor` recognise a standalone install and do not tell it to use npm.
- Upgraded flagged transitive packages and removed the unused `repomix` and `glob` development dependencies.
- Removed internal development documents and unused starter files from the public repository. The published npm package contents are not affected.

### Upgrade

- **Required:** Only if you edited a file under `.priozar/` by hand: make sure every timestamp has seconds, such as `2026-01-01T10:00:00Z`. Priozar writes them this way itself.
- **None:** Otherwise, existing project memory needs no migration.

## [0.3.14] - 2026-12-22

**Fix** — Saving project state on Windows.

### Fixed

- On Windows, saving a change over existing project state failed, because the state backup was flushed through a read-only handle.

### Upgrade

- **Recommended:** On Windows, update to 0.3.14. A save that failed left the earlier state in place, so run that command again after updating.

## [0.3.13] - 2026-12-21

**Fix** — Release tags and the site footer.

### Changed

- Release tags are now `v<version>`, such as `v0.3.13`. Publishing from a tag accepts only this form.
- The priozar.sh footer stays at the bottom of the window on short pages.

### Upgrade

- **None:** Existing project memory needs no migration.

## [0.3.12] - 2026-12-21

**Fix** — Runtime integrity and installation diagnostics.

### Fixed

- Detect mismatched package and compiled versions, incompatible MCP content and missing or unexpected local tools before serving a project.
- Check local discovery with `priozar mcp --verify` or `priozar doctor --mcp`. Inspect the local server version with `priozar mcp --version`.
- Find competing launchers with `priozar doctor --installations` without executing them or changing client settings.

### Upgrade

- **None:** Existing project memory needs no migration. Restart your MCP client after updating the executable it uses.

## [0.3.11] - 2026-12-21

**Feature** — Manual memory import.

### Added

- Preview a Markdown or plain text note, JSON records or one selected assistant response with `priozar memory import <file>`. Use `--apply` to create local proposals for human review.
- Validate and scan the selected batch before writing. Record the source checksum and record number, skip repeated imports and preserve review decisions.
- Verify anonymous MCP discovery, upgrade guidance and local project recovery in CI. The connection guides explain how to find upgrade steps if an app omits a tool.

### Upgrade

- **None:** Existing memory needs no migration. Older clients may skip items with import provenance. Upgrade clients before sharing imported records. If the connector lacks `get_upgrade_guide`, read `/upgrade.md` on the guide site or run `priozar upgrade` locally.

## [0.3.10] - 2026-12-21

**Feature** — Project onboarding briefs.

### Added

- Run `priozar onboard` for a read-only Markdown introduction to a project, its team practices, technology stack and current priorities.
- Distinguish profile guidance from repository evidence. Include approved conventions and how-tos without requiring role configuration.

### Upgrade

- **None:** Existing projects need no migration. Review the brief before sharing it.

## [0.3.9] - 2026-12-21

**Feature** — Role-based handoff packs.

### Added

- Run `priozar handoff pack --role <role>` to print a starting brief from approved memory.
- Define team roles in `.priozar/handoff-roles.json` with ordered memory IDs and kinds. No roles are built in.
- Use `--max-tokens` to reduce the project budget. Complete records are selected without truncation.

### Upgrade

- **None:** Existing memory needs no migration. To use handoff packs, define roles in `.priozar/handoff-roles.json` and review the output before sharing it.

## [0.3.8] - 2026-12-20

**Feature** — Local MCP memory retrieval and proposals.

### Added

- `list_memory` returns paginated summaries, defaulting to approved items. Filter by status or kind.
- `get_memory` retrieves an item with its source and review details. Both read tools label unapproved records as `UNTRUSTED_DATA`. AI records lacking reviewer attribution stay out of approved results.
- `propose_memory` submits an AI proposal through the existing local CLI secret scan. Approval and rejection stay in the terminal.

### Changed

- The repository memory reader skips symbolic link files and refuses directories resolving outside the project. The local MCP withholds records flagged by the secret scan.

### Upgrade

- **Recommended:** Restart your local `priozar mcp` server after updating and refresh the client's tool list. Existing memory files require no migration.

## [0.3.7] - 2026-12-20

Local memory capture and review.

- Record human memory with `memory add` or submit untrusted agent proposals with `memory propose`.
- Review pending items with `memory list --status proposed` and `doctor`. Approve or reject with a reason while retaining the original proposer.
- Add, approve and reject require interactive confirmation. This guards against accidental automation. A pseudo-terminal can still simulate input.
- Memory writes use the quality gate's secret patterns. Review files before committing because pattern matching can miss secrets.

### Upgrade

- **None:** Existing memory files remain readable. Use `priozar memory list --status proposed` to find pending reviews.

## [0.3.6] - 2026-12-20

CLI help clean-up. Every command and subcommand explains itself, for people and for AI agents.

### Added

- `priozar <command> --help` and `-h` print help for every command and subcommand: what it does, its arguments, every switch, and what it changes.
- `priozar help <command> [subcommand]` prints the same help.
- `priozar help --all` prints the full reference that plain `priozar help` used to print.
- A generated page for every command in `docs/cli/`, with an index. They are published on the website at `/docs/cli/commands` and `/docs/cli/<command>`, and listed in `llms.txt` and the sitemap.
- The MCP tool `get_cli_reference` returns a `command-<name>` section for every command, including its switches.

### Changed

- `priozar help`, `-h` and `--help` now print a short list of commands in groups. The full text moved to `priozar help --all`.
- `--help` exits 0 for a command that has help. It used to exit 2 as an unknown option. An unknown help topic still exits 2.
- `priozar memory` drops its own help text and uses the shared help, so its usage error now points to `priozar memory --help`.
- One typed registry in `apps/core-cli/src/help/` is the single source for command help, the full reference, the `docs/cli/` pages, the MCP sections and the website pages. Tests fail if any of them drifts from it.

### Upgrade

- **None:** Nothing to do. A script that relied on `--help` exiting 2 should check for 0 instead.

## [0.3.5] - 2026-12-20

Memory item schema. The format for project memory, ahead of capture in 0.3.7.

### Added

- A memory item is one file in `.priozar/memory/`. It has a kind (learning, convention, how-to, gotcha or decision-summary), a title and body, a scope, a trust status, provenance, and optional references and sensitivity.
- Trust status is proposed, approved, rejected (with a reason) or superseded (naming the item that replaces it).
- Provenance is a person, or an AI with an agent name and an opaque session id. No transcript or prompt is kept. When a person edits an AI's proposal, the proposer stays and `editedBy` records the editor.
- Optional `references` list the paths, symbols or decisions an item refers to, so a later release can flag memory whose file is gone.
- `priozar memory list [--json]` and `priozar memory show <id>` read the items. They change nothing.
- `priozar memory --help` explains the subcommands, the switches and what the files are. It is the first command with its own help text, and the rest follow in 0.3.6.
- `priozar doctor` warns when an item file was skipped.

### Changed

- The repository store refuses a `person` scope and a `personal` sensitivity. They are reserved until storage for personal items is decided.
- Each item file carries its own `schemaVersion`, and unknown fields are kept. A file written by a newer Priozar, with an unknown kind, or damaged is skipped with a reason and does not stop a command, so an older install keeps working.

### Upgrade

- **None:** Nothing to do. There are no memory items until capture arrives in 0.3.7, and `priozar memory list` reports "No memory items."

## [0.3.4] - 2026-12-20

Upgrade tracking. A project remembers which Priozar version it last reviewed, so `priozar upgrade` shows every release it skipped.

### Added

- A project records the Priozar version its upgrade actions were last reviewed at, in `.priozar/upgrade.json`. It is a file of its own because the state metadata schema is strict and an older Priozar would refuse an extra field.
- `priozar upgrade` with no `--from` now lists every release since the recorded version. `--from` still overrides it. With no record, it shows only the installed release and says how to start tracking.
- `priozar upgrade --acknowledge` records the installed version after the user has handled the actions. It is the only write, and it refuses with `--from` or `--json`.
- `priozar init` records the installed version for a new project.
- `priozar doctor` warns when required upgrade actions were added since the recorded version. A project with no record is not judged.
- The MCP tool `project_upgrade` on the local server runs `priozar upgrade` in the current project. It only lists actions.

### Changed

- The `--json` output of `priozar upgrade` adds a `recorded` field.

### Upgrade

- **Recommended:** In each existing project, run `priozar upgrade`, handle any required actions with the user's approval, then run `priozar upgrade --acknowledge`. From then on, `priozar upgrade` shows only what is new.

## [0.3.3] - 2026-12-19

Agent upgrade guide. An AI agent can find what changed in Priozar and what a project must do about it.

### Added

- Each release's notes carry an `### Upgrade` block. Every action in it is marked **Required**, **Recommended** or **None**. The block is written for every release since 0.2.0, and a test fails when a release lacks one.
- `priozar upgrade` lists the upgrade actions of the installed release. `priozar upgrade --from <version>` lists every release after that version, oldest first, and `--json` gives the same as JSON. The command only lists actions and never runs one.
- The MCP tool `get_upgrade_guide` returns the same steps, with an optional `from` version. It is on the hosted server and the local one.
- A page at priozar.sh/upgrade, with a plain-text copy at `/upgrade.md`, an entry in the sitemap and a line in `llms.txt`. The footer is unchanged.
- The tracking prompt has one more line: at the start of a session, run `priozar upgrade` and offer the user any required actions. An agent runs a required action only after the user approves.
- The release checklist describes the Upgrade block.

### Changed

- The roadmap moves the memory work from 0.3.3 through 0.3.8 to 0.3.4 through 0.3.9.

### Upgrade

- **Recommended:** Add the new line to the tracking prompt in `CLAUDE.md`, `AGENTS.md` or the tool's instruction file: "At the start of a session, check the project status, then run `priozar upgrade` and offer the user any required actions." The current prompt is at priozar.sh/connect.md.

## [0.3.2] - 2026-12-19

Stack-agnostic hardening. Priozar no longer assumes a Node or web layout.

### Added

- Dependency rules read the manifests of other stacks: `requirements.txt`, `pyproject.toml`, `Pipfile`, `go.mod`, `Cargo.toml`, `pubspec.yaml`, `Gemfile`, `mix.exs`, `pom.xml`, `build.gradle` and `build.gradle.kts`, `Package.swift`, `Podfile`, and `.csproj`, `.fsproj` and `.vbproj` files. A Python, Go, Rust, Dart, Java, Swift or .NET project is judged on what it declares. A manifest with no reader yet (`deno.json`) is still reported as not verified, not failed.
- Bootstrap detects Dart and Flutter (`pubspec.yaml`), Swift (`Package.swift`, `Podfile`, `.xcodeproj`), Gradle and Android (`build.gradle*`, `settings.gradle*`), and .NET project files.
- Project-root discovery falls back on any known manifest, not only `package.json`, when there is no `.git` or `.priozar`.
- The release checklist records the footer and changelog standard for every CoJack Labs app.
- The priozar.sh footer has a credit line, "Developed by CoJack Labs", where CoJack Labs links to cojacklabs.com and opens in a new tab. It shows on beta and production, and nothing else in the footer changed.

### Changed

- Comment governance picks the comment syntax by file type, so a trailing `# TODO` in Python or Ruby, `-- TODO` in SQL or Lua, `; TODO` in Clojure and `<!-- TODO -->` in HTML or Vue are found, and a marker inside a string is not. It now also reviews Dart, C, C++, Scala, Elixir, SQL, Vue, Svelte and other source types.
- The dependency scan outside Git skips installed-package and build folders of other stacks (`venv`, `target`, `Pods`, `obj`, `site-packages` and similar), so they cannot contribute manifests that are not the project's own.
- The generated code targets are empty until the team names them in `priozar.config.json`. They no longer default to `src/backend`, `src/frontend` and `tests`, and the fullstack engineer prompt asks the team where code belongs when none are set. A config that already names targets is unchanged.
- The bootstrap report lists project files by pattern, such as `*.csproj` and `*.xcodeproj`, as it already did for `*.sln`.

### Upgrade

- **Required:** If the project adopted a profile in `strict` mode, run `priozar audit`. Python, Go, Rust, Dart, Java, Swift and .NET projects are now judged on their manifests, so `priozar done` refuses while a `must` dependency rule is unmet. Fix the manifest or give the rule an approved exception.
- **Recommended:** If the project relied on the old default code targets (`src/backend`, `src/frontend`, `tests`), name them under `codeTargets` in `priozar.config.json`. A config that already names targets is unchanged.

## [0.3.1] - 2026-12-16

Legacy migration. Repositories that still use the AutoForge layout can move onto Priozar.

### Fixed

- A repository with AutoForge 0.1, which installed into a visible `autoforge/` folder, was reported as having no installation, so `priozar migrate` refused it. `priozar migrate` now finds that folder when it holds the AutoForge package file, backs it up in full and replaces it with a current install. A folder named `autoforge/` without that file is left alone.
- `priozar migrate` now says what to run next (`priozar migrate brand`) to move the state from `.autoforge/` to `.priozar/`.
- On a fresh clone, `priozar status` and `priozar recap` still failed because the session files were missing (0.3.0 fixed only `doctor`). Both now rebuild those files from tracked state before reading, as `doctor` does. The `project_status` and `project_recap` MCP tools run these commands, so they work on a fresh clone too.

### Added

- Migration tests for the AutoForge 0.1 visible-folder layout. The layout was checked by running the AutoForge 0.1.2 and 0.2.0 commands from their git history through `migrate`, `migrate brand` and `doctor`.

### Upgrade

- **Required:** If the repository still has an `autoforge/` folder (AutoForge 0.1) or a `.autoforge/` state folder, run `priozar migrate`, then `priozar migrate brand`. Back up the repository first.

## [0.3.0] - 2026-12-16

Fresh-clone recovery. A repository cloned from git no longer reports a partial install.

### Added

- `priozar changelog` shows Priozar's release notes in the terminal: the latest release, one release by version (`priozar changelog 0.2.1`), every release (`--all`), or JSON (`--json`). `priozar changelog compile` is unchanged.
- A changelog page on priozar.sh at `/changelog`, newest release first, with a plain-text copy at `/changelog.md`, a footer link, the footer version, and only the version, linking to that release (`/changelog#v0-3-0`), which on a beta or staging build also shows the short commit it was built from (`v0.3.0 (1fb8de2)`) while production shows the version alone, and an entry in the sitemap and `llms.txt`.
- The npm package now includes `CHANGELOG.md`.

### Fixed

- A fresh clone has none of the gitignored session files, and `doctor`, `status` and `recap` reported the install as partial. A missing `session.json` or `doctrine-session.json` is now rebuilt from the tracked state when the project identity matches. Work in progress gets its session rebuilt from the tracked work.
- Missing tracked state (such as `work.json`) or a mismatched project identity is still reported as damage.
- A fresh clone also lacks the gitignored agent contract, and `doctor` warned that none was found. `doctor` and `workflow start` now rebuild a neutral `generic` contract for an initialized project, and `doctor` says so. `priozar contract generate <agent-id>` still replaces it with one for a specific agent, and an existing contract is never overwritten.
- An agent contract copied from another machine named that machine's folder as the project root. Reading it now rewrites the root to the real one.

### Changed

- The 0.3 plan puts fresh-clone recovery first as 0.3.0, then legacy migration (0.3.1), stack-agnostic hardening (0.3.2) and the memory and handoff work (0.3.3 to 0.3.8).
- Work for a version is validated on `dev`, and one `dev` to `main` pull request is opened as the last step of each version.

### Upgrade

- **Recommended:** Run `priozar doctor` once. A fresh clone is now rebuilt on its own, and `doctor` says what it rebuilt.

## [0.2.1] - 2026-12-16

Search and AI discoverability for priozar.sh. No CLI changes.

### Added

- Automated npm publishing behind the owner's approval: a release tag runs the verification, then waits in the protected `npm-release` environment before publishing the five packages with npm trusted publishing (no stored token).
- `robots.txt` that lets search engines and AI search crawlers in, with the sitemap address.
- `sitemap.xml` listing every public page.
- A canonical address and link-preview tags (Open Graph, Twitter card) on every page, using the Priozar logo.
- Structured data on the home page: `SoftwareApplication`, `Organization` and `WebSite`.
- A summary and the sitemap address at the top of `llms.txt`.

### Changed

- Each docs page and the agents page has a description of what it covers.
- The 404 page asks search engines to leave it out.

### Upgrade

- **None:** No CLI changes. Nothing to do.

## [0.2.0] - 2026-12-15

A power-user profile: state your standards once, and every project adopts them.

### Added

- A user profile of standards (`priozar profile`) that projects adopt, with
  exceptions that need your approval.
- `priozar audit`, a profile check in the quality gate, and the profile rules in
  status, the build context and two MCP tools.
- `status --json` carries the profile line when a project has adopted a profile.

### Changed

- In a project adopted in `strict` mode, `priozar done` refuses while a `must`
  rule is broken.
- `priozar profile apply` with no `--mode` asks in a terminal, and refuses
  without one, instead of choosing a mode for you.
- A dependency rule is reported as not verified, not failed, when the project
  has a manifest of a stack Priozar cannot read (for example `requirements.txt`
  or `go.mod`), so teams on other stacks are not blocked from `done`.
- A branch rule counts only branches that exist on `origin`. With no `origin`
  branches it is reported as not verified.

### Upgrade

- **Recommended:** To use the profile, run `priozar profile` and then `priozar profile apply --mode <advisory|strict>` in each project. Without it, nothing changes.
- **Recommended:** A project adopted in `strict` mode now has `priozar done` refuse while a `must` rule is broken. Choose the mode deliberately.

## [0.1.0] - 2026-12-12

The first release of Priozar, the successor to AutoForge. Versioning starts
again at 0.1.0, so commands and project files may still change between minor
releases. The `autoforge` command, `.autoforge/` state and `AUTOFORGE_*`
variables keep working through a compatibility window.

### Added

- `priozar mcp` runs a local MCP server, so an agent can run a project with no
  prior install: `claude mcp add priozar -- npx -y @cojacklabs/priozar mcp`.
  It adds 13 project tools to the framework and validation tools.
- `@cojacklabs/priozar-mcp`, an MCP server library with read-only framework and
  validation tools over stdio or Streamable HTTP, and a hosted server built on
  it.
- A website with setup guides for Claude, ChatGPT, Antigravity and Grok Build,
  the documentation, and instructions that agents can read.

- The hybrid-storage boundary now includes a reproducible JSON-versus-
  SQLite benchmark, explicit adoption thresholds, an SDK-only projection port,
  and migration, fingerprint, transaction, WAL, retention, and recovery rules.
  Current measurements defer SQLite adoption and keep tracked files canonical.
- A built-in code-commenting doctrine and generated Agent-contract guidance now
  require concise explanation at non-obvious intent and contract boundaries
  while prohibiting syntax narration, prompt transcripts, stale commentary, and
  comment-density quotas. `autoforge gate check` objectively rejects `TODO` and
  `FIXME` markers that lack a same-line AutoForge `task.*` or `issue.*`
  reference; semantic comment quality remains a review responsibility.
- Validation evidence now optionally records the source revision (git HEAD
  SHA + content fingerprint for dirty working trees), execution environment (platform, Node
  major version, CI flag), and a gate-definition fingerprint at capture
  time (`autoforge gate check`). Readiness evaluation
  (`autoforge evidence summary`, `src/quality/readiness.ts`) excludes
  evidence whose revision, dirty working-tree contents, environment, or
  per-gate definition no longer matches the current scope from authority
  selection. A summary is not ready until every configured required gate has
  applicable evidence; legacy unscoped records remain readable but cannot
  authorize a currently scoped summary.

### Changed since AutoForge 0.25.3

- The Core CLI is published as `@cojacklabs/priozar` and provides the
  `priozar` executable. `autoforge` remains as a deprecated alias that prints a
  notice on interactive terminals. The supporting packages are now
  `@cojacklabs/priozar-protocol`, `-core` and `-sdk`. The
  `@cojacklabs/autoforge*` names are deprecated rather than removed.
- Project state is read from `.priozar/` first, falling back to `.autoforge/`.
  `priozar migrate brand` moves a project with a recoverable backup, mirrors the
  `.gitignore` rules and validates the copy before removing the old directory.
  `priozar init` and `priozar attach` now create `.priozar/` for new projects;
  a project that only has `.autoforge/` keeps working until it is migrated.
  AutoForge 0.25.x cannot read a `.priozar/` project, so upgrade every machine
  that works on one before creating or migrating it.
- `PRIOZAR_*` environment variables take precedence over `AUTOFORGE_*`.
  `priozar.config.json` is read before `autoforge.config.json`. The protocol and
  SDK keep their AutoForge identifiers as deprecated aliases.
- Work-scope patterns treat `.autoforge` and `.priozar` as the same leading
  directory, so existing work items keep governing a migrated project.
- Agent adapters write `priozar:<agent>` managed-block markers and the
  `priozar check --hook claude` hook. Blocks and hooks installed under the
  AutoForge names are recognised and rewritten on the next setup.

### Fixed since AutoForge 0.25.3

- State stores (artifact registry, validation evidence, traceability, twin,
  agent handoffs, planning) and the workspace inventory now follow a migrated
  `.priozar/` directory instead of reading an empty `.autoforge/` path.
- `migrate` and `contract generate` name `priozar` and the directory actually
  used.

# AutoForge history

Releases published as `@cojacklabs/autoforge`, which is no longer supported.

## [0.25.3] - 2026-08-30

### Fixed

- `autoforge contract generate <agent-id>` now derives `validationCommands`
  from the project's `.autoforge/config.json` `qualityGates`, matching the
  orchestration path's existing behavior, instead of unconditionally
  hardcoding `npm test`. Falls back to `npm test` only when no quality gates
  are configured.
- Validation-evidence readiness now evaluates authoritative, superseding
  gate results by gate and scope instead of treating every historical
  required failure as a current blocker (`autoforge evidence` output and
  `src/quality/readiness.ts`).
- Evidence ordering now sorts by chronological instant rather than insertion
  order.

### Added

- A `paused` work status, alongside `autoforge pause "<reason>"` and
  `autoforge resume <task|issue> <id>` commands, so a task or issue can stop
  mid-flight (session ends, status becomes `paused`, reason is recorded)
  without being marked `completed` or left misleadingly `active`. Resuming
  moves the item back to `active` and opens a new session, mirroring
  `autoforge start`'s conflict rules exactly.

## [0.25.2] - 2026-08-25

### Fixed

- Require the corrected Core and SDK patch releases so fresh pnpm installations
  cannot resolve the unsupported workspace-range artifacts.

## [0.25.1] - 2026-08-25

### Package releases

| Package                           | Version  | Release status                                    |
| --------------------------------- | -------- | ------------------------------------------------- |
| `@cojacklabs/autoforge`           | `0.25.1` | Core CLI compatibility release                    |
| `@cojacklabs/autoforge-protocol`  | `0.1.0`  | Initial public protocol contract                  |
| `@cojacklabs/autoforge-core`      | `0.1.1`  | Corrected initial public Core package             |
| `@cojacklabs/autoforge-sdk`       | `0.1.1`  | Corrected initial public programmatic facade      |
| `@cojacklabs/autoforge-agent`     | `0.1.0`  | Private experimental package; independently gated |
| `@cojacklabs/autoforge-providers` | `0.1.0`  | Private experimental package; independently gated |

This release set is the Changesets baseline import. Candidate versions were
assigned before Changesets was installed, so no additional version bump is
pending for the entries above. All subsequent public-package changes require a
changeset.

`0.25.2` is the first supported registry release for this milestone. A mistaken
`0.25.0` npm publication was withdrawn before release approval, while `0.25.1`
was superseded after its dependency floor allowed pnpm to select unsupported
Core and SDK artifacts.

### Added

- Bare autoforge and the status command now render one SDK-backed structured project-status model through fixed summary, work, and next views, with JSON preserving the protocol envelope. (decision.bare-autoforge-and-the-status-command-now-render-one-sdk-backed-structured-proje)
- Explicit attachment now resolves paths inside Git repositories to a canonical repository root, treats submodules as independent projects, maps linked worktrees to their owning project, and preserves exact non-Git paths. (decision.explicit-attachment-now-resolves-paths-inside-git-repositories-to-a-canonical-re)
- The Core interactive TUI is removed; autoforge tui remains only as a temporary read-only compatibility alias over SDK-backed status output, while interactive prompting belongs to the separate AutoForge Agent. (decision.the-core-interactive-tui-is-removed-autoforge-tui-remains-only-as-a-temporary-re)
- The AutoForge SDK is stabilized as a public protocol-versioned injected-operation facade. Its corrected first supported registry version is 0.1.1. (decision.the-autoforge-sdk-is-stabilized-as-a-public-0-1-0-protocol-versioned-injected-op)
- AutoForge protocol version 1 defines canonical provider-neutral cross-agent handoffs as tracked structured project truth, while transcripts and provider runtime state remain ignored. (decision.autoforge-protocol-version-1-defines-canonical-provider-neutral-cross-agent-hand)
- The experimental AutoForge Agent begins as a separate local SDK consumer with one injected OpenAI provider, mandatory plan approval, preflighted bounded edits, Core validation, streaming completion, and protocol-v1 handoffs. (decision.the-experimental-autoforge-agent-begins-as-a-separate-local-sdk-consumer-with-on)
- AutoForge Agent stores local provider credentials only in native operating-system credential facilities behind an Agent-owned injected vault, with hidden terminal entry and no plaintext fallback. (decision.autoforge-agent-stores-local-provider-credentials-only-in-native-operating-syste)
- Core delegates eligible bare invocation and the allowlisted credentials namespace to a separately installed AutoForge Agent through versioned process negotiation while every explicit Core command and noninteractive bare invocation remain deterministic. (decision.core-delegates-eligible-bare-invocation-and-the-allowlisted-credentials-namespac)
- v0.25 compatibility is anchored by a frozen v0.24 project fixture and a provider-neutral Claude-to-Codex handoff fixture rather than raw conversational transcripts. (decision.v0-25-compatibility-is-anchored-by-a-frozen-v0-24-project-fixture-and-a-provider)
- AutoForge 0.25.2 is the approved first supported v0.25 registry release, with compatibility migration guidance, independently versioned Protocol/Core/SDK packages, corrected publishable dependency ranges, and complete local and remote validation evidence. (decision.autoforge-0-25-0-is-prepared-as-an-audited-release-candidate-with-compatibility)

### Fixed

- Core and SDK `0.1.1` replace workspace-only dependency ranges from their
  unsupported `0.1.0` artifacts with npm-compatible ranges, allowing pnpm and
  other external package managers to install the public package set.
- Completed project relocation repairs an existing generated Agent contract to the destination project root, while absent optional contracts and bootstrap manifests remain valid uninitialized state. (decision.completed-project-relocation-repairs-an-existing-generated-agent-contract-to-the)

## [0.24.0] - 2026-08-23

### Added

- **Continuous Product Evolution Engine**: the digital twin now projects
  every governance, domain, design, strategy, and traceability signal
  alongside work, decisions, and evidence — closing the north-star's
  v0.24 milestone by making `autoforge twin` a true whole-project graph
  instead of a work/decision-only projection:
  - The twin node-type schema was extended with `phase`, `task`, `issue`,
    `strategy`, `validation-evidence`, and `specification` node types
    (replacing the former collapsed `work`/`risk` types), so phases,
    tasks, and issues each project with their own dedicated node type.
  - Constitution rules now project as `constitution` nodes with `governs`
    edges to every work item they apply to (via the same
    `selectApplicableRules` matcher used elsewhere); domain concepts
    project with `models` edges back to the decisions and specifications
    that established them.
  - Specifications, active strategy assessments, traceability links, and
    validation evidence all project into the twin: specifications with a
    direct twin counterpart (`architecture`, `screen`, `component`,
    `flow`, `api`, `domain`) keep their own type, the rest project as a
    generic `specification` node; only `active` strategy assessments
    project, with `assesses`/`resulted-in` edges; traceability links
    project as edges only (no separate node); validation evidence
    projects with `validates`/`traces` edges.
  - `autoforge twin generate` now reads all six additional domains in
    parallel alongside the original five and includes them in the
    generated projection.
  - `autoforge why` now surfaces validation-gate evidence linked to a
    matched decision's related work as a `Validation: <gateId> (<status>)`
    line.
  - Documented the full agentic-AI-facing capability surface — a new
    "Full Capability Map" section in `docs/AUTOFORGE_AGENTIC_AI_GUIDE.md`
    covering every domain (work lifecycle, memory, strategy, learning,
    governance, design, orchestration, the digital twin, traceability,
    and the global workspace) with when-to-use guidance for each.

### Fixed

- **`gate check` now stamps recorded evidence with the active work
  item's id**: found during a live end-to-end audit of the Continuous
  Product Evolution loop — `autoforge gate check` recorded validation
  evidence but never attached the active work item's id, so the new
  `autoforge why` validation surfacing had nothing to match against
  outside of unit tests that injected the field manually. The loop now
  closes in practice, not just in isolated tests.
- **Twin generation no longer crashes on 7 of 13 specification types**:
  an unchecked cast from `SpecificationType` to the twin's node-type enum
  meant `design`, `token`, `state`, `responsive`, `product`, `research`,
  and `intent` specifications threw an uncaught schema error inside
  `autoforge twin generate`. Fixed with an exhaustive type mapping and a
  generic `specification` fallback node type.
- **Stale pre-v0.24 twin caches no longer crash `twin show`/`twin
query`**: a cache written by an older AutoForge version using the
  since-removed `work`/`risk` node types now degrades gracefully to "no
  twin found, run generate" instead of throwing, since the twin cache is
  gitignored and always regenerable.
- **Onboarding prompts now default to `autoforge attach`, not `init`**,
  for new projects: `init` alone never registers a project in the global
  workspace, so agents following the README's copy/paste onboarding
  prompt could initialize a project that then never appeared in
  `autoforge projects list`.

## [0.23.0] - 2026-08-23

### Added

- **Product Strategy & Prioritization Engine**: a new `strategy` domain
  closing the north-star's v0.23 milestone — recording an explainable,
  multi-factor, categorical judgment on any feature, phase, task, or
  issue, with **no blended numeric score**:
  - `autoforge strategy assess <work-id>` records eight factors
    (`--alignment`, `--value`, `--risk`, `--cost`,
    `--evidence-strength`, `--dependency-pressure`, `--complexity`,
    `--release-constraint`, each `low`/`medium`/`high`/`uncertain`), a
    human-assigned `--decision` (`now`/`next`/`later`/`backlog`), and a
    required `--rationale`. Every assessment unconditionally writes a
    linked decision via the same mechanism `autoforge decide --evidence`
    uses, so `autoforge why` also surfaces strategy calls.
  - `autoforge strategy list [--decision <label>] [--work <id>]`,
    `show <id>`, and `history <work-id>` query assessments; assessments
    are append-only with an explicit `--supersedes` chain, mirroring the
    decision-memory convention.
  - The active work item's active assessment is surfaced in context
    packets as a new `## Strategy Assessment` section — an optional,
    non-budgeted field (modeled on the existing `workflow`/`contract`
    fields), not routed through the ranked/budgeted candidate system
    doctrines and decisions compete in.
  - Deliberately kept independent from `autoforge orchestrate
prioritize` (v0.21's narrow 0-100 scheduling tiebreaker for
    already-orchestrated work): a strategy assessment informs a human's
    decision to prioritize; it does not compute or replace the
    orchestration priority itself.
- **Global install is now the advertised primary onboarding path**:
  `README.md`, `CONTRIBUTING.md`, and a fully rewritten
  `docs/QUICKSTART.md` now lead with `npm install --global` (or the
  `yarn`/`pnpm` equivalent) and bare `autoforge` commands, matching how
  the CLI already behaves as a per-machine control plane (global
  workspace registry, cross-project history, `autoforge update`'s
  existing global-vs-local detection). Local `--save-dev` + `npx` is
  now an explicitly scoped fallback for environments that cannot retain
  a persistent global install. `docs/QUICKSTART.md` — previously
  orphaned and describing an entirely different, no-longer-existing
  AutoForge product (autopilot levels, recipes, a training loop) — was
  rewritten from scratch against the actual current command surface and
  linked from `README.md`.

### Fixed

- **`autoforge why` surfaces linked evidence**: closes a v0.22
  design-to-plan scope gap — `formatDecisionMatches()` now appends an
  `Evidence: <id>, <id>` line beneath a matched decision whenever
  evidence records reference it via `resultingDecision`.
- **`projects list --json` duplicate implementation consolidated**: the
  flag already worked, but was implemented twice across two branches of
  `runProjectsCommand`; consolidated into one code path.
- **North-star roadmap doc reconciled**: `dev/AUTOFORGE_ULTIMATE_NORTH_STAR_v0.8-v0.25.md`
  carried a phantom `v0.15.0` "Interactive AutoForge CLI" milestone that
  pushed every subsequent milestone number one version higher than the
  authoritative revised roadmap; renumbered and reconciled.

## [0.22.0] - 2026-08-23

### Added

- **Learning & Evidence Engine**: three new durable domains —
  `hypothesis`, `experiment`, and `evidence` — closing the canonical
  `hypothesis → experiment → evidence → decision → updated specification`
  chain from the north-star roadmap:
  - `autoforge learning hypothesis add|list|show|status` — records a
    testable belief with a free-text `--metric`/`--target`.
  - `autoforge learning experiment add|list|show|complete` — an
    experiment may test multiple hypotheses at once.
  - `autoforge learning evidence add|list|show` — nine evidence kinds
    (`analytics`, `beta-feedback`, `support-ticket`, `bug-report`,
    `usability-study`, `experiment-result`, `performance-metric`,
    `interview`, `ai-evaluation`), linkable to an experiment, a
    hypothesis, and/or a work item simultaneously — not mutually
    exclusive.
  - `autoforge decide --evidence <id>` closes the loop: recording a
    decision stamps `resultingDecision` back onto every referenced
    evidence record, making the chain mechanically traceable rather than
    just linkable by convention.
  - The digital twin (`autoforge twin generate`) now projects
    hypothesis/experiment/evidence as nodes, with `tests`, `produced-by`,
    `informs`, and `resulted-in` edges connecting them to the rest of the
    project graph.

### Notes

- Evidence recorded against a decision is not yet surfaced by
  `autoforge why` — the data is correctly linked, but the primary
  read-query command doesn't yet show it. Tracked as
  `issue.surface-evidence-in-why-search`.
- This milestone was self-exercised end-to-end against AutoForge's own
  project state before release: a real hypothesis about the
  documentation-gate feature's effectiveness, an experiment, evidence
  from this project's own v0.21.1/v0.21.2 release history, and a
  decision closing the loop, all traceable via `resultingDecision` and
  visible in the twin projection.

## [0.21.2] - 2026-08-23

### Added

- **Data and security work kinds**: `autoforge intent assess --kind data|security`
  are now first-class intent kinds, each with a dedicated `data-change`/
  `security-change` workflow definition (research → planning →
  implementation → validation stages).

### Fixed

- **Silent planning-artifact overwrite**: `intent assess --artifact <kind>
--persist` previously wrote to a fixed `.autoforge/planning/<kind>.json`
  path, silently clobbering any prior artifact of the same kind. Artifacts
  are now namespaced by source fingerprint
  (`.autoforge/planning/<kind>/<fingerprint>.json`); `planning list` now
  shows every stored version, and `isFresh()` correctness was improved to
  check the exact artifact rather than "the latest."
- **Undiscoverable project lifecycle block**: a freshly registered project
  had `lifecycle: undefined`, which `autoforge use` silently treated as
  blocked for every mutating command while `projects list`/`show` still
  displayed it as `active`. New registrations now default to
  `lifecycle: active`, and the blocked-command error names the exact fix
  (`autoforge projects update <path> --lifecycle active`).
- **Low-quality generated user stories**: the `user-stories` planning
  artifact no longer lowercases leading acronyms, no longer doubles
  trailing punctuation, and states the shared objective once instead of
  repeating it on every line.

### Notes

A backlog triage also confirmed six previously-filed issues were already
fixed in 0.21.x, discovered by a reporting session running a stale global
`pnpm` install (v0.20.3) rather than a live defect. See
`.autoforge/state/decisions.json` for the individual audit records.

## [0.21.1] - 2026-08-22

### Fixed

- **Store empty-state handling**: `constitution`, `domain`, and `planning`
  commands no longer crash with raw uncaught `ENOENT` stack traces when run
  before their underlying store has been initialized. `ConstitutionStore`,
  `DomainStore`, and `PlanningArtifactStore` now resolve `null` (matching
  the existing `TwinProjectionStore` convention) and the CLI reports a
  friendly `invalidState` message with the command needed to initialize.
  See `docs/planning/0.21/V0.21.1_ENOENT_HARDENING.md`.

## [0.6.0] - 2026-08-16

### Major Features & Compliance Hardening

- **Shift-Left Security & Quality Gate Runner (`autoforge gate check`)**:
  - Implemented sequential gate execution: Secret Detection → Parse Check → Prettier Format → ESLint Rules → TypeScript Typecheck → Unit Test Suite.
  - Added secret scanning against high-entropy API keys, OAuth tokens, GitHub PATs, and AWS credentials.
  - Added configurable threshold manifest in `devops/quality_gates.yaml`.

- **Audit-Ready Policy Manifests (`policies/`)**:
  - Added machine-readable policy definitions:
    - `policies/software_development_policy.yaml` (SDLC 7-phase mapping & evidence rules).
    - `policies/change_management_policy.yaml` (2-stage approvals, rollback plans, and emergency hotfix paths).
    - `policies/access_control_policy.yaml` (Least-privilege, environment separation, secret hygiene).
    - `policies/incident_response_plan.yaml` (SLA tiers, escalation paths, and post-mortems).

- **Automated Evidence Collection (`autoforge audit` & `evidence/`)**:
  - Implemented `EvidenceManager` to generate audit-ready **SDLC Compliance Traceability Matrices** (`evidence/traceability_matrix.json`) mapped against SOC 2 Type II and ISO 27001 Secure SDLC criteria.
  - Added structured storage for gate evaluation records (`evidence/test_reports/`) and change approvals (`evidence/change_records/`).

- **Strict AI Agent CI/CD Constraints**:
  - Updated agent prompts (`fullstack_engineer`, `qa_engineer`, `devops_engineer`) to mandate Conventional Commits (`type(scope): message`), minimum 80% test coverage floors, zero hardcoded credentials, and rollback verification in deployment runbooks.
  - Upgraded GitHub Actions CI workflow template (`devops/ci/web_app.yml`) to 2026 multi-job audit standards.

## [0.5.0] - 2026-08-16

### Major Features & Enhancements

- **Durable Orchestration Kernel (Pillar 1)**:
  - Added embedded, transactional SQLite persistence via `node:sqlite` in `.autoforge/runtime/autoforge.db`.
  - Added canonical typed domain models: `WorkItem`, `Run`, `GateResult`, `Decision`, and `Approval`.
  - Added CLI commands: `autoforge autopilot [--dry-run] [--level <0-3>] [--task "<objective>"]`, `autoforge status <run-id>`, and `autoforge approve <approval-id>`.

- **Advanced Research & Risk Discovery Layer (Pillar 2)**:
  - Added proactive risk scanner (`autoforge research scan`) to identify financial, authentication, AI, and data sensitivity triggers.
  - Added readiness check (`autoforge readiness check`) to enforce tracking of `APPLICATION_RISK_PROFILE.md`, `DATA_INVENTORY.yaml`, `THREAT_MODEL.md`, and `ACCESSIBILITY_PLAN.md`.

- **Telemetry & Governed Learning (Pillar 3)**:
  - Added streaming telemetry collector (`.autoforge/training/telemetry.jsonl`) tracking token usage, quality gate pass rates, and retries.
  - Added CLI commands: `autoforge metrics` for live SDLC metrics and `autoforge train [--from-last-N <N>] [--apply]` to extract failure patterns and propose prompt/recipe patches.

## [0.4.2] - 2026-08-16

### Fixes & Improvements

- **Snapshot Resolution Fix**: Updated `scripts/generate_snapshot.js` to resolve bundled `repomix` binary directly via Node resolution rather than relying on global `npx` execution, fixing command-not-found errors in `pnpm` and monorepo environments.
- **Added Script Shortcut**: Added `"repomix": "repomix"` to `package.json` for convenient repository packing.

## [0.3.0] - 2025-10-29

### Major Features

- **Autopilot Orchestration** — Agents run 24/7 without manual blocking. Autonomous state machine with 4 autonomy levels (0=manual, 1=supervised, 2=full autopilot, 3=adaptive).
- **Continuous Learning** — Models improve from every execution. Training pipeline with 7 learning patterns and 6 feedback loops for prompt improvement and recipe evolution.
- **Faster Initialization** — New projects in 5 minutes (2 steps), existing projects in 2 minutes (1 step).
- **Real-Time Observability** — Track agent performance with metrics tracking and quarterly reviews.

### Documentation

- **Complete Documentation Standardization** — Copy/paste first design principle across all user materials.
- **7 New Feature Documentation Files** (~500 KB) — Comprehensive guides for autopilot, training, and expansion.
- **4 User Paths** — New user, existing user, developer, and team lead journeys clearly documented.
- **100+ Release Verification Items** — V030_RELEASE_CHECKLIST.md for comprehensive quality assurance.

### Technical Improvements

- **Whitelist Distribution** — npm package now includes only essential framework files and user-facing documentation (24 included, 15 internal files excluded).
- **repomix.config.json Placement** — Configuration template now properly placed in project root to avoid conflicts with user snapshots.
- **Backwards Compatible** — 100% compatible with v0.2 workflows. All existing users can upgrade safely.

### Changes

- Updated `README.md` with autopilot features and quick-start paths.
- Completely rewrote `docs/QUICKSTART.md` with Path A (new projects) and Path B (existing projects).
- Created `docs/AUTOFORGE_AUTOPILOT_ENGINE.md` (130 KB) — Full orchestration specification.
- Created `docs/AUTOFORGE_AI_MODEL_TRAINING.md` (120 KB) — Training system specification.
- Created `docs/AUTOFORGE_EXPANSION_SYNTHESIS.md` (100 KB) — Big picture and roadmap.
- Created `docs/AUTOFORGE_EXPANSION_QUICK_START.md` (25 KB) — 1-page reference.
- Created `docs/UPDATE_SUMMARY.md` — v0.2 → v0.3 migration guide.
- Created `docs/BEFORE_AFTER_COMPARISON.md` — Visual improvements and metrics.
- Created `docs/DOCUMENTATION_ROADMAP.md` — Navigation guide for all user types.
- Refactored `scripts/build_dist.js` — Changed to whitelist approach for cleaner npm distribution.
- Updated `bin/autoforge.js` — Fixed repomix.config.json placement in init/upgrade commands.

### Success Metrics

- Setup time: 3-6x faster (30 min → 5 min for new projects)
- Resume time: 5-7x faster (15 min → 2 min for existing projects)
- Copy/paste readiness: 100%
- Documentation completeness: 100%
- Backwards compatibility: 100%
- Link validity: 100%

## [0.2.0] - 2025-10-28

Highlights

- Default install directory renamed to `.autoforge/` (legacy `autoforge/` still supported by CLI and validators).
- Added STOP/APPROVAL gates with `max_retries` across core prompts for safe handoffs.
- Introduced recipe-based orchestration: `docs/blueprint/recipes/*` and enhanced `automation_bootstrap` to select recipes.
- Added integration registry `ai/integrations.yaml` and optional roles (integration_engineer, payments_engineer, data_analyst, compliance_officer) with prompt stubs.
- New quality gates: tests present and CI config present, with planning stubs accepted.
- New multi-project guide: `docs/AUTOFORGE_MULTI_PROJECT_GUIDE.md`.
- Added recipe-driven CI templates under `devops/ci/`.

Changes

- CLI supports `.autoforge` for init/upgrade/validate/refresh and legacy fallback.
- `scripts/generate_snapshot.js` + manifest include_globs updated for `.autoforge`.
- `README.md` and `docs/QUICKSTART.md` updated with new paths, recipes, and links.
- `bin/autoforge.js` refresh includes the multi-project guide for agent retraining.

## [0.1.x]

- Initial public release of @cojacklabs/autoforge with config-driven workflow, planning-first quality gates, project snapshot, and onboarding prompt generator.
