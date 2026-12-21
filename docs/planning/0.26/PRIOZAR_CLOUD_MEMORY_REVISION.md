# Priozar Cloud Memory: Revision

Status: **Adopted on 2026-12-16 and kept as the design record.** The owner
chose option D, **cloud-first**, with a **local offline copy**, and approved the
revised North-Star and the 36-phase roadmap. The authoritative texts are the
[North-Star](./PRIOZAR_FRAMEWORK_NORTH_STAR.md) and the
[Organization Roadmap](./PRIOZAR_ORGANIZATION_ROADMAP.md). This document keeps
the reasoning: the options, the offline sync rules, the release automation plan
and the stack-agnostic audit.
Written: 2026-12-16, as a draft, and approved the same day.

> Delivery update (2026-12-20). The 0.3 row below records the original order.
> The [Organization Roadmap](./PRIOZAR_ORGANIZATION_ROADMAP.md) puts local MCP
> memory in 0.3.8, handoffs in 0.3.9, onboarding in 0.3.10 and import in 0.3.11.

## Direction in one paragraph

Priozar becomes the primary memory for a team's development projects. Memory,
project status and structure live behind an authenticated cloud API and are
served to any AI over MCP, so Claude, ChatGPT, Antigravity, Grok and others
read the latest state from Priozar instead of relying on one AI to export its
own memory. AIs add what they learn as they work. A new AI, or a new team
member, reads a handoff pack or an onboarding brief and starts with the
project's purpose, how the organization works, its stack and its current
priorities. Teams stop tracking which projects are registered on which local
machine.

## What the owner asked for

1. Priozar is the primary AI memory, served over MCP, owned by no single AI.
2. Knowledge is captured into Priozar while AIs work, plus a manual import for
   older memory.
3. Handoff packs turn that memory into a starting brief for any AI, tuned to a
   role such as mobile or API integration work.
4. Onboarding briefs welcome new members and new AIs.
5. A cloud database on an authenticated API replaces the local list of
   registered projects.
6. **Priozar never assumes a language, framework or vendor.** Every
   organization uses its own stack and preferences. Examples such as Expo,
   WorkOS or TypeScript are never built in.

## Honest limits

- **A handoff is faster, not instant.** A new AI still reads the code. Priozar
  removes the rediscovery of decisions, conventions, priorities and past
  mistakes, which is most of the cost.
- **Memory cannot be reliably pulled out of an AI after the fact.** The
  vendors offer no clean export. Capture while the work happens, through the
  MCP, and offer a manual import for what already exists.
- **MCP support differs by client.** Sign-in and tool support vary between
  ChatGPT, Claude, Antigravity and Grok. Plan for the weakest client the team
  uses. See `research/mcp-client-requirements.md`.
- **Memory is text that other AIs will read.** A poisoned or careless entry
  can steer a later AI. Memory must be treated as untrusted input until a
  person approves it (see the trust model below).

## The conflict with the current plan

The direction collides with commitments made in `3fb8a13`:

| Current commitment                                                           | Where it is stated                      | What the new direction needs                                               |
| ---------------------------------------------------------------------------- | --------------------------------------- | -------------------------------------------------------------------------- |
| Repository files stay canonical; the hosted copy is a rebuildable projection | Organization Layer rule 3, invariant 14 | AIs outside the repo (web chat, other clients) can only write to a service |
| The Git repository root is the canonical project boundary                    | Invariant 3                             | A project is identified by an id in the cloud, not by a path on a machine  |
| Core, the CLI and the local MCP work with no account                         | Organization Layer rule 2, non-goals    | Cloud-first memory, but local use should survive                           |
| Global registration is explicit and local                                    | Invariant 4, global workspace           | A cloud registry per organization                                          |
| Priozar never requires a cloud account                                       | Non-goals                               | Core value now depends on one                                              |

Nothing here has been changed. The options below decide which commitments
move.

## Options

### A. Repository canonical, cloud a mirror (the current plan)

Memory is written to files in the repository. The cloud is a synchronized
copy served over MCP.

- Strongest portability and review: memory is in Git, diffable, and survives
  any vendor.
- **Does not fit the goal.** An AI in a web chat has no repository to write
  to, so capture depends on a local agent, which is the problem to solve.

### B. Cloud primary for memory, repository holds a mirror

The cloud is the system of record for shared memory, the project registry and
status. Each project keeps an exported mirror in the repository
(`.priozar/memory/`) that a person can review and that the local core reads
offline. Changes sync both ways with revisions.

- Fits the goal: any AI reads and proposes memory through the remote MCP.
- Keeps portability: the mirror is a full export, readable without the service.

### C. Cloud only

No repository copy; the local CLI is a client of the API.

- Simplest model and the cleanest "one source of truth."
- Offline use ends, an outage stops all work, exit is an export button at
  best, and private memory has one place to be breached.

### D. Split by kind of data (recommended and chosen)

Choose the source of truth per kind of record:

| Kind of record                                                                 | Source of truth | Why                                                                                         |
| ------------------------------------------------------------------------------ | --------------- | ------------------------------------------------------------------------------------------- |
| Memory items, handoff packs, onboarding briefs, request inbox, queue, registry | **Cloud**       | AIs and people write them from anywhere, outside any repository                             |
| Decisions, work items, evidence, gate results that block `done`                | **Repository**  | They gate releases, need pull-request review and must work offline                          |
| Everything above, as a copy                                                    | The other side  | Cloud holds a projection of the repository records; the repository holds a mirror of memory |

Memory a team wants to keep can be promoted into a decision, which moves it
from the cloud to the repository through review.

## Trade-offs

| Concern                   | A: repo canonical               | B: cloud primary, repo mirror             | C: cloud only            | D: split (recommended)                                        |
| ------------------------- | ------------------------------- | ----------------------------------------- | ------------------------ | ------------------------------------------------------------- |
| Any AI can write memory   | Only with repo access           | Yes                                       | Yes                      | Yes                                                           |
| Uptime                    | Service outage costs reads only | Outage blocks writes; mirror serves reads | Outage blocks all work   | Outage blocks memory writes; gates and decisions keep working |
| Offline use               | Full                            | Read from the mirror, queue writes        | None                     | Gates and decisions fully; memory read from mirror            |
| Privacy of private memory | Stays in the team's repo        | Stored with us, encrypted, per tenant     | Same, with no local copy | Same as B for memory; governance stays in the repo            |
| Tenant isolation          | Not at risk (data is local)     | Every row and token scoped to one org     | Same                     | Same as B; smaller surface than C                             |
| Leaving Priozar           | Nothing to do                   | Mirror is the exit                        | Export only              | Mirror plus repo records are the exit                         |
| Conflicts                 | Git handles them                | Needs revisions and a merge rule          | None                     | Revisions for memory; Git for governance                      |
| Complexity                | Lowest                          | High                                      | Medium                   | Highest                                                       |

## Decision and recommendation

**Chosen by the owner on 2026-12-16: D, cloud-first, with a local offline
copy** (see [Offline copy and sync](#offline-copy-and-sync)). Cloud is the primary store for memory and the project registry,
the repository stays canonical for governance records, and each project
carries a mirror so the local core works offline and a team can always leave.

It keeps what makes Priozar trustworthy (reviewable decisions, gates that work
offline, no lock-in) and gives the owner what he asked for (memory no single
AI owns, readable by every AI, and no per-machine project list).

Guardrails that come with it:

1. **Local-only stays supported.** A project may opt out of the cloud, and the
   local core never requires an account to finish work.
2. **Full export at any time**, in the mirror format, and complete deletion on
   request.
3. **Tenant isolation first.** An organization id on every record, scoped
   tokens for each call, and no cross-tenant caches. Built and tested before
   any other hosted feature.
4. **Memory is untrusted until approved.** Each item records who or what wrote
   it (a person, or which AI and session), and starts as `proposed`. Only a
   person can approve it, in the signed-in web app or a terminal, never through
   an MCP tool. MCP clients are told to treat unapproved items as data, not
   instructions.
5. **Secrets are kept out.** The existing secret scan runs on every write.
   Items are encrypted at rest with per-tenant keys, and the audit log records
   reads and writes.
6. **Conflicts are shown, not merged silently.** Memory carries revisions. A
   clash on a decision or work item goes to a person.
7. **A small registry lives in the account**, keyed by the project id that
   already exists. `priozar link` connects a repository to it. The local list
   of projects becomes a cache.

## Offline copy and sync

The owner's requirement: a person using the Priozar CLI on a laptop in airplane
mode, or with no connection, can be **caught up on pending tasks and action
items and can act on them**. The cloud stays the source of truth for shared
memory. The local copy is a working replica that syncs back.

### What the local copy holds

A snapshot of what one person can see, stored on their machine (not in the
repository), per organization:

- the projects they belong to and their registry entries;
- approved and proposed memory items, handoff packs and onboarding briefs;
- the ranked queue, their own priorities, and the tasks and action items
  assigned to or claimable by them;
- recent status for each project.

Every record keeps its **revision** and the time of the last sync, and the CLI
says how old the copy is. The project mirror in each repository (decisions,
work, evidence) is unchanged and works offline as it does today.

### What works offline

| Action                                                          | Offline                                                              |
| --------------------------------------------------------------- | -------------------------------------------------------------------- |
| Catch up: see pending tasks, action items, queue, recent memory | Yes, from the copy, with its age shown                               |
| Read memory and handoff packs; build a brief for an AI          | Yes                                                                  |
| Add a memory item or a note                                     | Yes, saved as `proposed`                                             |
| Add a request                                                   | Yes                                                                  |
| Change own priorities, update a task's progress                 | Yes                                                                  |
| Start or pause work; record a decision; run the gate            | Yes (these already live in the repository)                           |
| Claim a task                                                    | Tentative: saved as a pending claim, granted or refused on reconnect |
| Approve a memory item, change a role, set up a connector        | No. It needs the server's authority, and the CLI says so             |

### How changes are kept

Offline changes are not saved as new copies of records. Each one is an
**operation** in a local append-only outbox: a unique id, the record, the
**revision it was based on**, the change, the device and the person. Operations
are applied by id, so sending the same one twice does nothing, and a crash in
the middle of a sync loses nothing.

### Syncing on reconnect

`priozar sync` runs on request, and the CLI offers it at start-up when it is
online. It pulls first, then sends the outbox. The server checks every
operation again, because roles and tokens may have changed while the person
was offline.

For each operation the server compares the revision it was based on with the
record's current revision:

| Situation                                                 | Result                                                                                              |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| The record has not changed in the cloud                   | Applied                                                                                             |
| New records (memory items, notes, comments, evidence)     | Always applied; nothing to clash with                                                               |
| The record changed in the cloud, but **different fields** | Merged field by field (base, theirs, mine) and applied                                              |
| The **same field** changed on both sides                  | **Conflict.** Neither side wins. Both versions are kept and the item is marked `conflicted`         |
| A priority, edited on two of one person's devices         | The later operation to reach the server wins, and the person is told which value was replaced       |
| Another person's priorities                               | No conflict: priorities are held per person                                                         |
| A claim made offline, and the task is still free          | Granted                                                                                             |
| A claim made offline, and someone else claimed it first   | Refused. The person sees who holds it, and their notes are kept as memory so the effort is not lost |
| The record was **closed** in the cloud                    | Comments and memory still apply; status changes do not, and the person is told                      |
| The record was **deleted** in the cloud                   | The offline change is not applied and is kept in the person's conflict inbox, never discarded       |
| The person's role or token no longer allows it            | Refused with the reason, and kept locally                                                           |
| The CLI is too old for the server's protocol              | Nothing is sent; the person is told to upgrade, and the outbox is kept                              |

Rules that always hold:

1. **Nothing is lost silently.** An operation leaves the outbox only when the
   server has acknowledged it. Refused or conflicted changes move to a local
   **conflict inbox**, and the person resolves them with `priozar sync
resolve`: keep mine, keep theirs, or edit.
2. **Conflicts on governance records go to Git.** Decisions, work items and
   evidence are canonical in the repository, so a clash there is a normal Git
   merge. The cloud catches up after the push.
3. **Clocks are not trusted.** Order comes from revisions and the server's
   receipt order, never from the device's time.
4. **Merging never touches approval.** A merge cannot turn a `proposed` memory
   item into an approved one. Only a person can, online.

### Security of the offline copy

The copy contains private memory on a laptop, so it is protected:

- it is encrypted with a key held in the operating system's keychain;
- it **expires**: after an offline grace period (proposed default 14 days, set
  by the organization) the CLI shows the copy read-only until it syncs, so a
  revoked person's stale access ends;
- signing out removes it, and an organization can require removal at the next
  sync after a member is removed;
- revocation cannot take effect while a machine is offline, which is what the
  grace period limits.

### Tests this requires

Airplane-mode runs of catch-up and every offline action; a concurrency matrix
for each row of the table above; a crash in the middle of a sync; a sync sent
twice; a clock set wrong on the device; a role removed while offline; and an
expired copy.

## North-Star changes (applied 2026-12-16)

The owner approved D, and these edits were made to the North-Star:

- Invariant 3: "The repository root is the canonical boundary for governance
  records. A project's identity is its id, which the cloud registry and the
  repository both hold."
- Organization Layer rule 3 and invariant 14: "Memory is stored in the cloud
  and mirrored to the repository. Governance records are canonical in the
  repository and projected to the cloud. Neither side is the sole copy."
- Non-goals: keep "dependent on a cloud account" for **Core and gating**, and
  drop it for memory and handoff.
- New invariant: **Priozar is stack-agnostic.** It never assumes a language,
  framework, vendor or package manager, ships no organization's standards,
  and treats every stack as a first-class one.
- New invariant: AI-written memory is untrusted until a person approves it.
- New invariant: the CLI works offline from a local copy of what a person
  can see. Offline changes are kept as operations and synced with conflicts
  surfaced, never lost.

## How the roadmap changes

The memory work moves in front of requests and connectors, because it is now
the core of the product. Phase releases stay `0.x.y`. The previous plan had 29
phases; this one has 36.

| Minor | Theme (new)                        | Phases                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Was                     |
| ----- | ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 0.2.0 | Personal profile                   | Ready. Plus the stack-agnostic fix to the dependency check (finding 1), recommended **before** publishing.                                                                                                                                                                                                                                                                                                                                                                                                                                                                              | 0.2.0                   |
| 0.3   | Memory and handoff, stack-agnostic | 0.3.0 fresh-clone recovery. 0.3.1 legacy migration. 0.3.2 stack-agnostic hardening. 0.3.3 agent upgrade guide. 0.3.4 upgrade tracking (the project records the version it last reviewed). 0.3.5 memory item schema (kind, provenance, trust, scope). 0.3.6 CLI help. 0.3.7 capture with secret scan. 0.3.8 handoff packs by role. 0.3.9 onboarding brief. 0.3.10 manual import of older memory. 0.3.11 memory tools in the local MCP.                                                                                                                                                   | new                     |
| 0.4   | Cloud memory (alpha)               | 0.4.0 tenant model, data rules, memory trust model. 0.4.1 accounts and organizations. 0.4.2 memory API with a person's approval in a terminal and a minimal `priozar link` (added 2026-12-17). 0.4.3 remote MCP memory tools. 0.4.4 local copy and offline catch-up (`priozar catch-up`, read-only offline). 0.4.5 offline outbox and sync with conflict handling (`sync`, `sync resolve`). 0.4.6 cloud project registry. 0.4.7 export, deletion and audit log. 0.4.8 memory review inbox, 0.4.9 stale memory check, 0.4.10 workflow setup interview, project layer (added 2026-12-17). | was 0.7                 |
| 0.5   | Requests and ranked queue          | 0.5.0 request record. 0.5.1 importance model. 0.5.2 ranked queue. 0.5.3 per-person priorities. 0.5.4 queue over MCP, local and remote.                                                                                                                                                                                                                                                                                                                                                                                                                                                  | was 0.3                 |
| 0.6   | Connectors                         | 0.6.0 connector contract. 0.6.1 GitHub App (read-only, per repository, derived data). 0.6.2 Featurebase webhooks into the inbox. 0.6.3 sync and deduplication. 0.6.4 opt-in code facts. Local-token readers become optional.                                                                                                                                                                                                                                                                                                                                                            | was 0.6 and 0.7.2 to .3 |
| 0.7   | Many projects and standards layers | 0.7.0 per-project strategy. 0.7.1 portfolio from the cloud registry. 0.7.2 cross-project queue. 0.7.3 layer model. 0.7.4 organization profile served from the cloud. 0.7.5 layer-aware audit and isolation tests.                                                                                                                                                                                                                                                                                                                                                                       | was 0.4 and 0.5         |
| 0.8   | Team operations                    | 0.8.0 roles. 0.8.1 shared claims. 0.8.2 team dashboard. 0.8.3 team approvals. 0.8.4 SSO and retention.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | 0.8                     |

What changed and why:

- **Capture comes first, locally.** The memory schema and trust model are
  proven in files before a service holds them.
- **The cloud follows immediately** (0.4) and is no longer last, because the
  product depends on it.
- **Offline use is its own pair of phases** (0.4.4 and 0.4.5): first a
  read-only copy so a person can catch up, then offline changes with sync and
  conflict handling.
- **The local project registry is retired in 0.4.6**, replaced by the account's
  registry.
- **Standards layers move after the cloud**, because the organization profile
  is served from it.

## Stack-agnostic audit

Read-only review of the code on `dev` at `3fb8a13`. No code was changed.

### What is already neutral

- **Quality gate commands are configured per project.** `qualityGates` is
  empty by default, and any command can be used, so a Python, Go or Dart team
  runs its own.
- **The secret scan and structured-syntax check** are language-neutral
  (JSON and YAML only).
- **The `branches` and `manual` profile checks** do not depend on a stack.
- **Bootstrap detection recognizes nine ecosystems:** Node, Python, Rust, Go,
  Java, Ruby, PHP, Elixir and .NET.

### Findings

| #   | Severity | Finding                                                                                                                                                                                                                                                                                                                                                                          | Where                                                              | Proposed fix                                                                                                                                                                                                                     | Phase |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| 1   | **High** | The `dependency` check reads only `package.json` and `composer.json`. For any other ecosystem it finds nothing and reports "not met," so in a `strict` project a `must` dependency rule **fails and blocks `done`** for a Python, Go, Rust, Dart or Java team. It should say "not verified" when no readable manifest exists.                                                    | `src/profile/inspect.ts`, `evaluate.ts`                            | **Fixed in `2f222f0`:** an unmet dependency rule is reported as not verified when the project has a manifest of a stack Priozar cannot read. Still to do in 0.3.2: readers for those ecosystems, so they can be judged properly. | 0.2.0 |
| 2   | Low      | The ignored folders for dependency scans are Node and PHP specific (`node_modules`, `vendor`, `dist`, `build`). In Git this is limited, because only tracked manifests count and dot-folders such as `.venv` are skipped. Outside Git every folder is scanned, so a non-dot folder such as `venv`, `target` or `Pods` could contribute manifests that are not the project's own. | `src/profile/inspect.ts`                                           | Use a neutral ignore set for the non-Git scan.                                                                                                                                                                                   | 0.3.2 |
| 3   | Medium   | Comment governance finds `TODO` and `FIXME` in `//`, `/* */`, leading `*` and leading `#` comments only. A trailing comment such as `x = 1  # TODO fix` (Python, Ruby, shell) is missed, as are `--` (SQL, Lua, Haskell), `;` and `<!-- -->` comments. Some source types are also not checked: Dart, C, C++, Scala, Elixir, SQL, Vue, Svelte.                                    | `src/quality/service.ts` (`commentPortion`, `SOURCE_FILE_PATTERN`) | Choose the comment syntax by file type, and widen the file list.                                                                                                                                                                 | 0.3.2 |
| 4   | Medium   | Ecosystem detection in bootstrap misses Dart and Flutter (`pubspec.yaml`), Swift (`Package.swift`, `Podfile`), Gradle and Android (`build.gradle*`), and `.csproj`. Mobile stacks are the main gap.                                                                                                                                                                              | `src/bootstrap/inspect.ts`                                         | Add those manifests and project types.                                                                                                                                                                                           | 0.3.2 |
| 5   | Low      | When no `.git` or `.priozar` exists, project-root discovery falls back to a `package.json`, and to nothing for other stacks.                                                                                                                                                                                                                                                     | `src/core/project.ts`                                              | Fall back on any known manifest.                                                                                                                                                                                                 | 0.3.2 |
| 6   | Low      | The generated config's code targets default to `src/backend` and `src/frontend`, which assumes a web-style layout.                                                                                                                                                                                                                                                               | `priozar.config.json` defaults                                     | Leave targets empty until the team sets them.                                                                                                                                                                                    | 0.3.2 |
| 7   | Low      | Priozar itself is installed through npm and needs Node 20 or later. A team on another stack must install Node to use the CLI or the local MCP.                                                                                                                                                                                                                                   | packaging                                                          | The hosted MCP needs no install. Consider a standalone binary later.                                                                                                                                                             | 0.4   |

Findings 1 to 6 were fixed in 0.3.2. Finding 7 stays with 0.4.

Not found: a built-in rule, doctrine or default that names a vendor or
framework. The doctrines (`frontend`, `backend`, `design`, `testing` and so on)
describe practices, not technologies.

## Release automation plan (not set up)

Thirty-six phase releases of five packages cannot sensibly be published by
hand. The owner approved automating publishing **behind his approval**. This is
a plan. Nothing here is configured, and no agent holds or uses an npm
credential.

**Flow**

1. The owner merges `dev` into `main` through a pull request and pushes the tag
   `priozar-v<version>`, as the
   [Release Checklist](../../PRIOZAR_RELEASE_CHECKLIST.md) describes today.
2. A workflow on that tag builds, tests and packs the five packages, checks
   that the tag matches the version, and runs `npm publish --dry-run`. This
   extends the existing Release Verification workflow.
3. A second job waits in a protected GitHub environment (`npm-release`) with
   the owner as the **required reviewer**. Nothing publishes until he approves
   the run.
4. After approval the job publishes in the checklist's order (protocol, core,
   sdk, the root package, mcp). It skips any package version already on npm,
   so a re-run is safe.
5. It then installs the published packages in an empty directory and runs
   `priozar version`. A failure stops the run. Nothing is unpublished; the fix
   is the next patch.

**Credentials.** Use npm trusted publishing (OIDC) with provenance, so no
long-lived npm token is stored in GitHub or given to an agent.

**Version bumps.** A script sets the five package versions, the internal `^`
ranges, the changelog heading and the lockfile in one step, replacing the
manual edits and the range check that fail when one is missed.

**Only the owner can:** register each package's trusted publisher on npm,
create the `npm-release` environment with himself as reviewer, push the tag
and approve each publish.

**An agent can:** write the workflow and the bump script in a pull request, and
run the dry run. It cannot publish.

**Not covered:** deploying the hosted service (Railway), which follows its own
schedule.

## Decided on 2026-12-16

1. **Cloud-first (option D)**, with a **local offline copy** so the CLI can
   catch a person up and let them act in airplane mode.
2. **Decisions, work items and evidence stay canonical in the repository**
   (split by data kind). Memory, handoffs and the project registry are
   cloud-primary.
3. **The repository mirror of memory is on by default**, and a project can
   switch it off.
4. **A project can be used with no account** for Core and gating.
5. **AI-written memory is untrusted until a person approves it.**
6. **Offline grace period: 14 days by default**, set per organization.
7. **The stack-agnostic dependency fix goes into 0.2.0.** Done in `2f222f0`.
8. **The reordered roadmap is approved:** 36 phase releases, cloud memory as
   0.4, offline in 0.4.4 and 0.4.5. It replaced the earlier
   [Organization Roadmap](./PRIOZAR_ORGANIZATION_ROADMAP.md).
9. **Publishing is automated behind the owner's approval.** Planned above, not
   set up.

10. **Customer data (decided 2026-12-16):** United States only at launch in one
    Railway region, with an EU region added only when a paying customer needs
    it. Memory is kept while the organization's account is active. A deletion
    request or a closed account takes effect within 30 days, and backups clear
    within a further 30 days. A team can export all of its memory at any time.

11. **Cloud approval and linking (decided 2026-12-17).** The order above is
    kept. Phase 0.4.2 adds approval of cloud memory by a signed-in person in a
    terminal and a minimal `priozar link`, so teams can share approved memory
    before 0.8.3 brings approval to the web app.

12. **Review, staleness and setup (decided 2026-12-17).** Three additions ship
    after 0.4.7 as 0.4.8 memory review inbox, 0.4.9 stale memory check and
    0.4.10 workflow setup interview (project layer). The approved numbers are
    unchanged; the roadmap has 41 phases.

## Still open

Nothing is open. The owner approved the final North-Star text and the data
terms on 2026-12-16.
