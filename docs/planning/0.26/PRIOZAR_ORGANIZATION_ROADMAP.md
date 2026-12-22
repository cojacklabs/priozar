# Priozar Organization Roadmap

Status: Authoritative delivery sequence from 0.3.0
Established: 2026-12-16
Replaces: the 29-phase roadmap of the same date, before the cloud memory
revision. The owner approved this 36-phase sequence on 2026-12-16.
Revised: 2026-12-16. The owner approved two fix releases at the front of
0.3 (fresh-clone recovery as 0.3.0, legacy migration as 0.3.1), so the
sequence is 38 phases and the memory work is 0.3.3 to 0.3.8.
Revised: 2026-12-19. The owner approved an agent upgrade guide as 0.3.3, so
the sequence is 39 phases and the memory work is 0.3.4 to 0.3.9.
Revised: 2026-12-19. The owner deferred recording the upgraded-from version to
0.3.4, so the sequence is 40 phases and the memory work is 0.3.5 to 0.3.10.
Revised: 2026-12-20. The owner put the CLI help clean-up before capture, so the
sequence is 41 phases and the memory work is 0.3.5 and 0.3.7 to 0.3.11.
Revised: 2026-12-20. The owner moved memory in the local MCP ahead of handoff packs, because he pastes prompts between sessions by hand. The order is now 0.3.7 capture, 0.3.8 memory in the local MCP, 0.3.9 handoff packs, 0.3.10 onboarding brief and 0.3.11 import. The phase count is unchanged.
Revised: 2026-12-17. The owner kept this order. Two gaps were closed without
moving any phase: 0.4.2 adds a person's approval of cloud memory and a minimal
`priozar link`, so outside teams can share approved memory before 0.8.
Revised: 2026-12-17. The owner approved three additions to 0.4 from the feature
brainstorm and placed them after the approved phases: 0.4.8 memory review
inbox, 0.4.9 stale memory check and 0.4.10 workflow setup interview (project
layer). 0.4.0 to 0.4.7 keep their numbers, and the sequence is 41 phases.
Governs: the Organization layer and cloud memory in the
[Priozar Framework North-Star](./PRIOZAR_FRAMEWORK_NORTH_STAR.md)
Design record: [Cloud Memory Revision](./PRIOZAR_CLOUD_MEMORY_REVISION.md)
(options, offline sync rules, release automation plan, stack-agnostic audit)
Starting point: 0.2.0, the power-user profile (release candidate on `dev`)

## Objective

Make Priozar the primary memory for a team's development projects, served to
any AI over MCP from an authenticated cloud account, with a local offline copy,
an importance-ranked work queue, several projects each with their own strategy,
and organization standards that never reach another tenant. Local use with no
account keeps working throughout.

## Decisions behind this plan

Agreed with the project owner on 2026-12-16:

1. **Cloud-first memory** with a **local offline copy**. Decisions, work items
   and evidence stay canonical in the repository.
2. **The repository mirror of memory is on by default**, and a project can
   switch it off. A project can be used with no account.
3. **AI-written memory is untrusted until a person approves it.**
4. **Offline grace period: 14 days by default**, set per organization.
5. **Accounts and sync move into Priozar** as an optional Organization layer.
   The future CoJack Labs AI keeps billing, a personal assistant and general
   memory.
6. **"Scheduled tasks" means an importance-ranked work queue.** Timed or
   recurring jobs are not part of this plan.
7. **Private code is read narrowly:** a read-only GitHub App, opt-in per
   repository, storing derived metadata and never source code.
8. **No organization's standards ship.** CoJack Labs' standards are data in
   the CoJack Labs organization, like any other tenant's.
9. **Priozar is stack-agnostic.**
10. **Each phase ships as its own release.** The first phase of a minor ships
    as `0.x.0`, and each later phase as `0.x.1`, `0.x.2` and so on. A minor is
    complete when its last phase ships.
11. **Publishing is automated behind the owner's approval.** See the
    [release checklist](../../PRIOZAR_RELEASE_CHECKLIST.md).

12. **Customer data (decided 2026-12-16):** United States only at launch, in one
    Railway region, with an EU region added only when a paying customer needs
    it. Memory is kept while the organization's account is active. A deletion
    request or a closed account takes effect within 30 days, and backups clear
    within a further 30 days. A team can export all of its memory at any time.
    Phase 0.4.0 builds to these terms.

13. **Cloud approval and linking come with the memory API (decided
    2026-12-17).** The owner kept the approved order. Phase 0.4.2 adds approval
    of cloud memory by a signed-in person in a terminal, and a minimal
    `priozar link` that connects one repository to one cloud project. Until
    roles arrive in 0.8.0, any member of the organization can approve. 0.4.6
    still delivers the full registry, and 0.8.3 adds approval in the web app.

14. **Review, staleness and setup join 0.4 (decided 2026-12-17).** The owner
    approved three picks from the feature brainstorm and chose to add them
    after 0.4.7, so no approved number changes: 0.4.8 memory review inbox,
    0.4.9 stale memory check and 0.4.10 workflow setup interview for the
    project layer only. The organization, team and personal layers still wait
    for 0.7.3. Each pick runs without a model: Priozar stores, validates and
    shows; the agents do the asking and reasoning.

## Rules for every phase release

A phase is released only when:

- its tests pass, `gate check` passes and the changelog names it;
- a decision is recorded for it in Priozar;
- project state written by an older patch still loads (no breaking state
  change inside a minor; a needed one waits for the next minor, with a
  migration);
- new behavior that changes what existing users see is additive or off by
  default;
- examples and fixtures use neutral names, and no organization's standards are
  added;
- the owner approves the publish and tag steps in the
  [Release Checklist](../../PRIOZAR_RELEASE_CHECKLIST.md). Agents do not
  publish, tag or merge to `main`.

Bug fixes take the next `y` as well, labeled **Fix** in the changelog, because
npm versions have three parts.

## Versioning note: features in patch releases

Shipping a feature phase as `0.x.y` is allowed before 1.0, because semantic
versioning lets anything change in 0.x. It has costs to plan for:

- **Ranges pull phases in automatically.** `^0.3.0` means `>=0.3.0 <0.4.0`,
  so every `0.3.y` is installed by anyone using that range, including
  Priozar's own packages. Each phase must therefore be safe to receive
  without action: additive, with state that older code can still read.
- **A patch no longer signals "fix only."** The changelog must label each
  release as Feature or Fix, and breaking changes wait for a minor.
- **Release volume.** Five public packages and 41 phases make hand publishing
  a burden; see the release automation plan in the design record.
- **Hosted compatibility.** A CLI patch must not require a newer hosted
  service. The CLI and the service negotiate a protocol version, and a phase
  never raises the minimum in a patch.
- **The internal range check** in the release workflow needs updating for each
  version, so the version bump is scripted.
- **From 1.0**, features return to minors and patches to fixes.

## 0.2.0: Personal profile (ready)

The user profile, `audit`, strict `done`, the three review fixes, neutral
examples with a test that no standards ship, and dependency rules that report
"not verified" for stacks Priozar cannot read. The owner publishes it.

## 0.3: Memory and handoff, local and stack-agnostic

Goal: capture, hand off and onboard from files, for any stack, before a service
holds anything.

| Release | Phase                        | Includes                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.3.0   | ~~Fresh-clone recovery~~     | **Fix.** A fresh clone has none of the gitignored state files, and Priozar reported the install as partial, so `doctor`, `status` and `recap` failed. A missing session or doctrine-session file is now rebuilt from tracked state when the project identity matches, and the project root is re-derived instead of trusting a stored absolute path (older manifests and agent contracts that hold another machine's root are rewritten once). `attach` and `check --repair` use the same rebuild. Missing tracked state is still reported as damage.                                                                                                                                                                                                                                                                                                                     |
| 0.3.1   | ~~Legacy migration~~         | **Fix.** Move repositories that still use the AutoForge layout onto Priozar, tested against the shapes of two real repositories.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 0.3.2   | ~~Stack-agnostic hardening~~ | A neutral ignore set for the non-Git scan, comment syntax chosen by file type with a wider source list, detection of Dart, Swift, Gradle and .NET projects, a project-root fallback on any known manifest, empty code targets by default, and readers for other stacks' dependency manifests so their rules can be judged.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 0.3.3   | ~~Upgrade guide~~            | Agents find what changed and apply it. An Upgrade block in each release (actions marked required, recommended or none), `priozar upgrade [--from <version>] [--json]`, the MCP tool `get_upgrade_guide`, an `/upgrade` page with `/upgrade.md` and a line in `llms.txt`, and one line in the tracking prompt. It only lists actions; an agent runs a required one after the user approves.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 0.3.4   | ~~Upgrade tracking~~         | A project records the Priozar version its upgrade actions were last reviewed at, in its own tracked file, `.priozar/upgrade.json`, because the state metadata schema is strict and an older Priozar would refuse an extra field. `priozar upgrade` with no `--from` then lists every release since that version. `priozar upgrade --acknowledge` writes the installed version after the user has handled the actions, and is the only write. `init` sets it for a new project, and `doctor` warns when required actions were added since. A read-only local MCP tool, `project_upgrade`, runs `priozar upgrade`.                                                                                                                                                                                                                                                          |
| 0.3.5   | ~~Memory item schema~~       | A typed memory item stored as one file per item in `.priozar/memory/`. Kinds: learning, convention, how-to, gotcha, decision summary. Provenance is a person, or an AI with an agent name and an opaque session id, and an edit by a person keeps the proposer and adds `editedBy`. Trust status is proposed, approved, rejected (with a reason) or superseded (naming its replacement). Scope is project, organization or `person`, and the repository store refuses `person`. An optional `references` list (path, symbol or decision) and an optional `sensitivity` label (`normal` or `personal`, and the repository store refuses `personal`). Each file carries its own `schemaVersion`, unknown fields are tolerated, and an older Priozar skips an item it cannot read with a warning. Read-only `priozar memory list` and `memory show`. Capture comes in 0.3.6. |
| 0.3.6   | ~~CLI help~~                 | Every command and subcommand has its own `--help` with an overview, its subcommands and every switch, so a person or an AI can learn the CLI from the CLI itself, for example `priozar memory --help`. One help registry, with one entry per command, feeds `--help`, `docs/PRIOZAR_CLI_REFERENCE.md` and the MCP `get_cli_reference` tool, and a test fails when a command has no help. `priozar help <command>` works too.                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| 0.3.7   | ~~Capture~~                  | `memory add` and `memory propose`, with the secret scan run before any write. Approval is a person's act in a terminal.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| 0.3.8   | ~~Memory in the local MCP~~  | Read and propose tools, with unapproved items marked as data, not instructions. No approval tools.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| 0.3.9   | ~~Handoff packs~~            | `handoff pack --role <role>` builds a starting brief for any AI within a context budget. Roles are data an organization defines, such as mobile or API integration; none is built in.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 0.3.10  | ~~Onboarding brief~~         | `onboard` gives a new person or AI the project's purpose, how the organization works, its stack (from the profile and detected facts) and current priorities.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 0.3.11  | ~~Import~~                   | A manual import of older memory (Markdown, JSON, or an AI's own export) that lands as proposed items.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 0.3.12  | ~~Runtime integrity~~        | Maintenance patch covering local build identity, MCP tool discovery and launcher diagnostics.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 0.3.13  | ~~Tags and footer~~          | Published using plain version tags. See [closeout](./V0.3.X_CLOSEOUT.md).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

See the [0.3.x closeout evidence](V0.3.X_CLOSEOUT.md) for each milestone, compatibility limits and release gates. Strikethrough tracks implementation, independently of publication.

### 0.3.10 onboarding verification

Implementation verified on 2026-12-21 in [PR #21](https://github.com/cojacklabs/priozar/pull/21).
The checkmarks cover the local [`priozar onboard` command](../../cli/onboard.md).
Release approval and npm publication are separate steps.

- [x] ~~Project purpose~~ — [Purpose selection](../../../src/commands/onboard.ts) labels the source. Tests cover discovery approval, vision updates and repository fallbacks.
- [x] ~~How the organization works~~ — The [adopted profile](../../../src/profile/schemas.ts) supplies applicable rules, exceptions and ask-first topics. [Memory eligibility checks](../../../src/memory/handoff.ts) restrict conventions and how-tos to approved, attributable records.
- [x] ~~Technology stack~~ — The brief separates profile guidance from [manifest and dependency evidence](../../../src/profile/inspect.ts). Tests distinguish a preferred database from a declared Python dependency.
- [x] ~~Current priorities~~ — The command ranks [open tasks and issues](../../../src/work/schemas.ts) by status, then orchestration priority and recency. Tests verify active work comes first and closed items stay out.

[Onboarding tests](../../../test/onboard.test.ts) also cover read-only operation, missing inputs, secret filtering and the context budget.
The [CLI reference](../../PRIOZAR_CLI_REFERENCE.md#onboarding-a-new-contributor-or-ai) explains how to use the brief.

### 0.3.11 import verification

- [x] ~~Manual Markdown and JSON import~~ — [The importer](../../../src/memory/import.ts) previews notes and validates the selected batch before writing.
- [x] ~~AI exports~~ — [CLI selection](../../PRIOZAR_CLI_REFERENCE.md#import-older-memory) extracts one assistant response from a supported conversation.
- [x] ~~Proposals only~~ — [Import tests](../../../test/memory-import.test.ts) verify review isolation, rejected and approved retries, secret detection and private record refusal.

The [memory command](../../cli/memory.md#priozar-memory-import) runs locally. Cloud memory remains open for 0.4.x.

## 0.4: Cloud memory (alpha)

[0.4.0 implementation and acceptance checks](./V0.4.0_FOUNDATION.md)

Goal: the authenticated account becomes the primary home of memory, readable by
every AI, with offline use. The service deploys on its own schedule; these
releases ship the matching client and contracts. It builds on the existing
hosting decisions (Railway, WorkOS AuthKit, `memory.priozar.sh`).

| Release | Phase                                    | Includes                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------- | ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.4.0   | Tenant model and data rules              | Organization isolation designed and tested first: an organization id on every record, row-level separation, per-tenant keys, and the memory trust model. **Built to the decided data terms** (US region, 30-day deletion, 30-day backup clearance, full export), plus the open WorkOS checks.                                                                                                                                                         |
| 0.4.1   | Accounts and organizations               | WorkOS AuthKit organizations, MCP sign-in for clients, and the signed-in endpoint.                                                                                                                                                                                                                                                                                                                                                                    |
| 0.4.2   | Memory API                               | Authenticated read, propose and approve, scoped to one organization and project, with revisions and an audit record. Approval is a signed-in person's act in a terminal, never an MCP tool or an AI's token; any member of the organization can approve until roles arrive in 0.8.0. A minimal `priozar link` connects one repository to one cloud project, so every read and write has a project.                                                    |
| 0.4.3   | Remote MCP memory tools                  | On `memory.priozar.sh`: read the latest memory and status, and propose learnings. Unapproved items are marked as data. No approval tools.                                                                                                                                                                                                                                                                                                             |
| 0.4.4   | Local copy and offline catch-up          | An encrypted local copy of what a person can see, `priozar catch-up`, the copy's age, and the grace period. Read-only offline.                                                                                                                                                                                                                                                                                                                        |
| 0.4.5   | Offline outbox and sync                  | Offline changes kept as operations, `sync`, field-level merge, conflicts kept for a person to resolve with `sync resolve`, and a conflict inbox. Rules are in the design record.                                                                                                                                                                                                                                                                      |
| 0.4.6   | Cloud project registry                   | The full registry on top of the 0.4.2 link: list, unlink and relink, several repositories per project, and the local list of registered projects becomes a cache.                                                                                                                                                                                                                                                                                     |
| 0.4.7   | Export, deletion and audit log           | A complete export in the mirror format, complete deletion on request, and an audit log of reads and writes.                                                                                                                                                                                                                                                                                                                                           |
| 0.4.8   | Memory review inbox                      | `priozar inbox` in the terminal lists proposed memory from every person and agent, with who proposed it (a person, or which agent and session), shows each item as a diff against its approved revision, and takes approve, reject with a reason, or edit then approve. The 0.4.5 sync conflicts appear in the same inbox; `sync resolve` is unchanged. It works for local-only projects too. Approval stays a person's act and is never an MCP tool. |
| 0.4.9   | Stale memory check                       | `priozar memory check`, run in the CLI or CI where the code is, flags memory whose referenced file is gone, whose referenced symbol is no longer found, or whose decision was superseded. Flagged items appear in the inbox with the reason. Only the flag (item, reason, path) reaches the cloud, never source, and no model is called, so a renamed symbol is reported as not found.                                                                |
| 0.4.10  | Workflow setup interview (project layer) | A published question set that any connected agent asks its human over the local or remote MCP. Priozar validates the answers, refuses invalid ones with the reason, and stores them as proposed project rules that a person approves in the inbox. Approved rules are written into the managed Priozar block of each supported agent's instruction file. Running it again with the same answers changes nothing.                                      |

Notes on 0.4.8 to 0.4.10:

- **0.4.8** builds on the 0.3.5 provenance and trust fields, 0.3.7 terminal
  approval and the 0.4.2 approve call, and receives proposals from 0.4.3.
- **0.4.9** needs memory items to record what they refer to (file paths,
  symbols, decision ids). Adding a references field to the 0.3.5 schema is
  proposed but not yet decided.
- **0.4.10** submits answers through the 0.3.8 and 0.4.3 propose tools. The CLI
  on `dev` already keeps a Priozar block in `CLAUDE.md`, `AGENTS.md` (Codex and
  Grok Build) and `GEMINI.md`; GitHub Copilot has no adapter yet, so the
  interview reaches only agents with an adapter.

## 0.5: Requests and ranked queue

Goal: requests and work rank by importance with an explanation, locally and
through the account.

| Release | Phase                 | Includes                                                                                                                         |
| ------- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 0.5.0   | Request record        | A `request` entity: source, kind (feature, bug, question), title, body, reporter signals, status. `request add`, `list`, `show`. |
| 0.5.1   | Importance model      | Severity and demand added to the strategy factors. A deterministic score with a written explanation.                             |
| 0.5.2   | Ranked queue          | `priozar queue` orders requests and work by score, with `--explain` and `--json`.                                                |
| 0.5.3   | Per-person priorities | Each member's priorities as an overlay. `queue --for <person>`. Conflicts between people are shown, not hidden.                  |
| 0.5.4   | Queue over MCP        | Read tools for the queue and requests, and one write tool to add a request, in the local and the remote MCP. No approval tools.  |

## 0.6: Connectors

Goal: requests and facts flow in from the team's tools, read-only.

| Release | Phase                     | Includes                                                                                                                                             |
| ------- | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.6.0   | Connector contract        | A read-only connector interface: capabilities, rate limits, provenance and an audit record of what was read. Fixtures and tests; no network in Core. |
| 0.6.1   | GitHub App                | Read-only, opt-in per repository, derived data only. Issues and pull requests become requests. Readers using a person's own token stay optional.     |
| 0.6.2   | Featurebase and the inbox | Webhooks into a hosted request inbox for the organization, with votes mapped to demand.                                                              |
| 0.6.3   | Sync and deduplication    | Idempotent sync with deduplication, links from requests to work, and a log of every read.                                                            |
| 0.6.4   | Code facts                | Optional, opt-in derived facts about a repository (structure, dependencies, tests). Never source text.                                               |

## 0.7: Many projects and standards layers

Goal: manage many projects without mixing their rules, and keep each
organization's standards its own.

| Release | Phase                       | Includes                                                                                                                                            |
| ------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.7.0   | Project strategy            | A per-project strategy and behavior setting (for example stability first or ship fast) that changes the weights used in ranking.                    |
| 0.7.1   | Portfolio from the registry | `priozar portfolio` summarizes the organization's projects from the cloud registry: status, queue head and risks.                                   |
| 0.7.2   | Cross-project queue         | One ranking over several projects, using each project's own weights, with a per-project cap. It never edits another repository.                     |
| 0.7.3   | Layer model                 | Built-in, organization, user and project layers with a fixed precedence. The 0.2 project copy migrates in place.                                    |
| 0.7.4   | Organization profile        | The organization's profile served from the cloud and imported read-only by members. Approval stays a human act.                                     |
| 0.7.5   | Layer-aware audit           | The project records its organization. `audit` and status name the layer each rule came from. Tests that no layer is shown outside its organization. |

## 0.8: Team operations

| Release | Phase             | Includes                                                                                                                                                |
| ------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.8.0   | Members and roles | Owner, admin, member and read-only roles. Per-member priorities held in the account.                                                                    |
| 0.8.1   | Shared claims     | Claims and leases across people and agents, extending the existing orchestration leases.                                                                |
| 0.8.2   | Team dashboard    | A multi-project view of the ranked queue and progress, including opt-in progress sync (metadata only).                                                  |
| 0.8.3   | Team approvals    | Organization admins approve memory, standards and exceptions in the signed-in web app, alongside terminal approval from 0.4.2. Still never an MCP tool. |
| 0.8.4   | Hardening         | SSO through WorkOS, audit export and retention controls.                                                                                                |

## Dependencies

```text
0.2 profile -> 0.3 local memory -> 0.4 cloud memory (0.4.0 tenant model gates every hosted phase)
0.4 cloud memory -> 0.5 queue over MCP -> 0.8 team views
0.4.2 link and approval -> 0.4.6 full registry; 0.4.2 approval -> 0.8.3 web approvals
0.4.6 registry -> 0.7 portfolio
0.4.2 approval + 0.4.3 remote tools -> 0.4.8 review inbox -> 0.4.9 stale check, 0.4.10 setup interview
0.4.10 project-layer rules -> 0.7.3 layer model
0.6 connectors -> 0.7 layers (organization profile)
```

## Open items

- **CLI help for users and AIs** is scheduled as 0.3.6, before capture, because
  capture adds `memory add` and `memory propose` with several switches that
  should ship documented. Until then `--help` after a command is a usage error
  with exit status 2, and only `priozar memory --help` works.
- Before the first paying customer, a short privacy statement should state the
  data terms above. This is a recommendation, not legal advice, and is not yet
  scheduled as a phase.
- Each phase becomes a Priozar feature and phase with tasks when it is
  scheduled, with a strategy assessment first. This document is the plan, not
  authorization to implement a phase.
- Billing and plans are out of scope here.
