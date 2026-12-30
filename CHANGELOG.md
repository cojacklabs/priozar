# Changelog

All notable changes to this project will be documented in this file.

<!-- priozar:changelog:start -->
<!-- priozar:changelog:end -->

## [Unreleased]

## [0.4.5-beta.2] - 2026-12-30

**Handoffs from Claude Code** — Save a record while the edit block is installed.

### Fixed

- With the Claude Code edit block installed, a session can save a record without
  an active task: it writes the draft to `.priozar/drafts/`, which the hook
  allows and `priozar handoff save` cleans up.

### Upgrade

- **Recommended:** If the edit block is installed, run
  `priozar check --install --agent claude` again. It adds the instruction on how
  to save a record.

This is a beta. Install it with `npm install --global @cojacklabs/priozar@beta`.

## [0.4.5-beta.1] - 2026-12-28

**Session handoffs** — Leave a record at the end of an AI session, and have the
next one check the code before it continues.

### Added

- The protocol package has a session record format that one AI session leaves
  for the next. It reads older handoffs, refuses text that looks like a secret
  and does not let a session confirm its own work.
- `priozar handoff save`, `list`, `show` and `pickup` keep one record per session
  in the project, without an account. `pickup` compares the record with your copy
  of the code and says to stop and ask when they do not match. It also reads
  records on fetched remote branches, so a copy that is behind still finds them.
- After a pickup says stop, the Claude Code edit hook blocks edits until the copy
  matches the record or `pickup --proceed` records that the person said to go on.

### Fixed

- Running a command from your home folder, or from a folder that is not in a
  project, no longer mistakes `~/.priozar`, the list of your projects, for a
  broken project.

### Upgrade

- **Recommended:** To use the edit block in Claude Code, run
  `priozar check --install --agent claude` again. It adds the instruction to pick up at the
  start of a session.

This is a beta. Install it with `npm install --global @cojacklabs/priozar@beta`.

## [0.4.4] - 2026-12-25

**Memory in your AI app** — Read and propose project memory from a connected
chat or coding app.

### Added

- Invited users who sign in to `https://mcp.priozar.sh/mcp` can create and
  list projects, read approved memory and propose changes from an AI app. A proposal
  waits until you approve it in your browser; the app cannot approve it. The
  public tools still need no account.

### Upgrade

- **None:** No project changes are needed.

## [0.4.3] - 2026-12-25

**Clearer sign-in** — See which account you are using, and sign in through a
shaky connection.

### Changed

- `priozar login` and `priozar whoami` show your email address and account
  status, as the service reports them. The address is not stored.
- `priozar login` names the account the service refused, and says how to sign in
  with another one.
- The sign-in and review links can be opened with Cmd+click or Ctrl+click in
  terminals that support hyperlinks.

### Fixed

- `priozar cloud propose --replace-pending` no longer fails when nothing is
  waiting to be replaced.
- `priozar login` no longer gives up on one dropped connection. It tries again,
  and if it still cannot connect it says what went wrong.

### Upgrade

- **None:** No project changes are needed.

## [0.4.2] - 2026-12-24

**Hosted project memory** — Propose from the terminal, approve in the browser
(preview).

### Added

- `priozar cloud link`, `list`, `show`, `propose` and `review` use project
  memory on the hosted service. It is separate from `priozar memory`, which
  stays in the project.
- A proposed change is not used until you approve it. `priozar cloud review`
  prints a page where you sign in again and approve or reject. At a terminal,
  press Enter to open it. No command approves anything.
- `priozar login` needs no options. It signs in to the hosted service, and
  `--server` names another one. The `--client-id` option and
  `PRIOZAR_CLOUD_CLIENT_ID` are gone: the service supplies its own.
- `priozar login` opens its page when you press Enter, and `login` and
  `whoami` name the service and workspace instead of internal IDs.
  `priozar whoami --json` still gives the IDs.
- An invited person who belongs to no organization gets a personal workspace at
  first sign-in.

### Upgrade

- **Recommended:** No project changes are needed. To try hosted memory, run
  `priozar login`, then `priozar cloud link` in your project.

Priozar still works without an account. The hosted service is a preview: do not
store sensitive or irreplaceable information in it.

## [0.4.1] - 2026-12-24

**Breaking** — One set of names, no migration commands, and optional sign-in.

### Removed

- `priozar migrate` and `priozar migrate brand`. Priozar 0.4.0 is the last version that converts project state written before `.priozar/`.
- The deprecated second command name, its `-agent` counterpart, the environment variables and configuration file that went with it, and support for its state directory. Only `priozar`, `priozar-agent`, `PRIOZAR_*`, `priozar.config.json` and `.priozar/` are read.
- The deprecated aliases in `@cojacklabs/priozar-protocol` and `@cojacklabs/priozar-sdk`, and the `current` and `successor` fields of `FRAMEWORK_IDENTITY`, which is now flat.
- The `legacyInventory` and `migrationPlan` fields of `priozar bootstrap inspect`, and the `legacy` installation status. A `.priozar/` folder without its state files is now reported as `partial`.
- The `stateDirectory` input of the MCP tool `generate_agent_instructions`.

### Changed

- The website has a new dark theme and logo, and uses IBM Plex Sans for body text.
- The Cursor and Antigravity rule files are now `.cursor/rules/priozar-context.mdc` and `.agents/rules/priozar.md`. The next agent setup renames the earlier files and keeps any text you added.
- Context packets carry the protocol name `priozar.context.v1`.
- Priozar Agent stores provider credentials in the system keyring under `com.cojacklabs.priozar-agent`.

### Upgrade

- **Required:** If a project's state is in a folder other than `.priozar/`, run `priozar migrate` and then `priozar migrate brand` with Priozar 0.4.0 before you upgrade, then `priozar check --install --agent <agent>` for each agent you use. Back up the repository first.
- **Required:** If your home folder has no `.priozar/` folder but has the one Priozar used before 0.1.0, rename it to `.priozar/`. It holds your list of projects and your personal profile.
- **Required:** Replace the deprecated command name, environment variables, configuration file name and SDK or protocol aliases in your own scripts and MCP client settings.
- **Required:** If a work item's `--include` patterns name the state folder a project had before it moved to `.priozar/`, create the work again with `.priozar/` patterns. The two names are no longer treated as one folder, and paths already recorded in project memory keep the old name.
- **Recommended:** Run `priozar check --install --agent <agent>` for each agent you use, to rename its rule file.
- **Recommended:** If you use Priozar Agent, enter the provider credential again with `priozar-agent credentials set openai`.

### Added

- `priozar login`, `logout` and `whoami` sign in to a hosted Priozar service
  (preview). Priozar still works without an account.
- `https://mcp.priozar.sh/mcp` accepts an optional sign-in (preview). The public
  tools work without it. Only invited organizations can use the account tools.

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

Fresh clones and older project layouts.

### Fixed

- `priozar migrate` now finds and converts the oldest project layout, and says what to run next.
- On a fresh clone, `priozar status` and `priozar recap` still failed because the session files were missing (0.3.0 fixed only `doctor`). Both now rebuild those files from tracked state before reading, as `doctor` does. The `project_status` and `project_recap` MCP tools run these commands, so they work on a fresh clone too.

### Upgrade

- **Required:** If the project's state is in a folder other than `.priozar/`, run `priozar migrate`, then `priozar migrate brand`, using Priozar 0.4.0 or earlier. Back up the repository first.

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

The first release of Priozar. Commands and project files may still change
between minor releases.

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
  comment-density quotas. `priozar gate check` objectively rejects `TODO` and
  `FIXME` markers that lack a same-line Priozar `task.*` or `issue.*`
  reference; semantic comment quality remains a review responsibility.
- Validation evidence now optionally records the source revision (git HEAD
  SHA + content fingerprint for dirty working trees), execution environment (platform, Node
  major version, CI flag), and a gate-definition fingerprint at capture
  time (`priozar gate check`). Readiness evaluation
  (`priozar evidence summary`, `src/quality/readiness.ts`) excludes
  evidence whose revision, dirty working-tree contents, environment, or
  per-gate definition no longer matches the current scope from authority
  selection. A summary is not ready until every configured required gate has
  applicable evidence; legacy unscoped records remain readable but cannot
  authorize a currently scoped summary.
