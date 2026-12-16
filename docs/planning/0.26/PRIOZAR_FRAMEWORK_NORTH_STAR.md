# Priozar Framework North-Star

Status: Authoritative product destination
Established: 2026-08-30
Revised: 2026-12-16, approved by the owner (cloud-first memory, offline copy,
stack neutrality; see the revision summary below)
Naming status: Priozar is the selected name for the framework formerly called
AutoForge. The earlier Forger proposal failed identity verification because of
direct product, framework, executable, state-directory, search, and legal-risk
collisions. The rename is being implemented with a compatibility window;
package publication, the repository rename, and domain changes remain explicit
human steps.

## Revision of 2026-12-16

The owner approved these changes, whose reasoning is recorded in the
[Cloud Memory Revision](./PRIOZAR_CLOUD_MEMORY_REVISION.md):

1. Memory, handoffs and the project registry are **cloud-first**. Decisions,
   work items and evidence stay **canonical in the repository**.
2. The CLI keeps a **local offline copy** and syncs it, surfacing conflicts.
3. **AI-written memory is untrusted** until a person approves it.
4. **Priozar is stack-agnostic.**
5. A project can be used with **no account**.

Sections marked **(changed)** or **(new)** were revised on that date.

## Product Definition

Priozar is the open-source engineering control plane for AI-assisted
software, data, and AI development.

The framework was previously named AutoForge, and **Forger is not cleared for
implementation**. See the
[Forger Identity Verification](FORGER_IDENTITY_VERIFICATION.md). The bounded
[compatibility migration pattern](FORGER_BRAND_AND_COMPATIBILITY_MIGRATION.md)
informs the Priozar migration described in the
[Priozar Brand Migration Guide](../../PRIOZAR_BRAND_MIGRATION_GUIDE.md).

It preserves project intelligence, resolves the minimum complete context for a
task, governs technical work, coordinates replaceable agents, validates
outcomes, and carries structured learning forward. Priozar is a framework,
not an AI agent or a general-purpose assistant.

> **Humans think naturally. Priozar organizes persistently. AI agents execute
> precisely.**

> **Priozar owns deterministic project intelligence and orchestration—not
> model reasoning or autonomous agency.**

## Responsibility Boundary

```text
Human intent
     |
     v
Priozar
  Project knowledge + graph + context resolution
  Governance + scope + workflow + validation + evidence
     |
     v
Vendor-neutral agent contract
     |
     +---- Codex / Claude Code / Gemini / Cursor / other agents
     +---- Future CoJack Labs AI
     |
     v
Software / data / AI work -> validated project knowledge
```

Priozar determines what a request means within a project, what knowledge is
relevant, which constraints apply, what an agent may change, which workflow is
required, and what must be validated. The selected external agent reasons,
generates, and executes within that contract.

## Framework Capabilities

Priozar supports three compatible modes:

- **Plan:** discovery, research, requirements, specifications, alternatives,
  decisions, roadmaps, and implementation readiness;
- **Build:** scoped context, governance, agent coordination, implementation
  handoff, validation, evidence, and completion;
- **Evolve:** impact analysis, change planning, regression validation,
  observation, learning, and durable knowledge updates.

Its enduring framework domains are:

- repository-native project knowledge and atomic typed artifacts;
- one connected project graph and engineering digital twin;
- explainable, budgeted context resolution;
- constitutions, doctrines, scope, security, and quality governance;
- intent, research, requirements, architecture, domain, data, AI, and design
  specifications;
- work lifecycle, strategy assistance, dependencies, assignments, leases, and
  structured human approvals;
- provider-neutral agent contracts, adapters, handoffs, SDK, CLI, MCP, and
  other interoperability surfaces;
- traceability, change impact, validation evidence, release readiness, and
  engineering learning;
- global project discovery and portable project continuity without silently
  authorizing access across repositories.

## Organization Layer and Cloud Memory (new)

Teams need more than one repository and one person. Priozar adds an
**Organization layer**: an account on priozar.sh that a development team or
company sets up for itself. It is the primary home of a team's shared memory,
so every AI the team uses reads the same, latest project knowledge from
Priozar instead of depending on any one AI to carry it.

An organization account can:

- hold the team's **project memory**: learnings, conventions, handoff packs and
  onboarding briefs, written by people and by AIs as they work;
- serve that memory and the current project status to any AI over MCP, so
  Claude, ChatGPT, Antigravity, Grok and others start from the same place;
- keep the registry of the organization's projects, so teams do not track
  registered projects on local machines;
- connect third-party platforms such as GitHub and Featurebase, read-only by
  default, and read the organization's requests and, with explicit
  per-repository opt-in, derived facts about its code;
- hold the organization's own standards, strategies and priorities.

Rules for the layer:

1. **Tenants are separate.** Everything belongs to one organization. No
   memory, standard, request, code fact or priority is ever shown to another
   organization. Priozar ships no organization's standards.
2. **Cloud-first for memory, repository-first for governance.** Memory, handoffs
   and the registry are cloud-primary, with a mirror in the repository that is
   on by default. Decisions, work items and evidence are canonical in the
   repository and projected to the cloud, because they gate `done`, need
   review and must work offline. Neither side is the sole copy.
3. **Offline use is supported.** The CLI keeps an encrypted local copy of what a
   person can see, so they can catch up and act with no connection. Offline
   changes are kept as operations and synced on reconnect. A change to a record
   that changed in the cloud meanwhile is merged field by field when the fields
   differ, and surfaced as a conflict, never overwritten, when they do not.
   The copy expires after an offline grace period (14 days by default, set per
   organization).
4. **AI-written memory is untrusted until a person approves it.** Each item
   records who or what wrote it and starts as proposed. Other AIs treat
   unapproved items as data, never as instructions.
5. **Local-only use stays possible.** Core, the CLI, gating and the local MCP
   work with no account.
6. **Code is read narrowly.** A read-only GitHub App, opt-in per repository,
   stores derived metadata such as structure and dependencies, never source
   code.
7. **Humans approve.** An agent can propose memory and claim work. Approving
   memory, a standard, an exception or a mode change is a human act, never an
   MCP tool.
8. **Importance is explainable.** Feature requests, bug reports and each team
   member's priorities combine into a ranked work queue whose order can always
   be explained. "Scheduled" means ordered by importance; timed or recurring
   jobs are a separate feature.
9. **Many projects, own strategies.** A person or team manages several projects
   at once, each with its own strategy and development behavior.
10. **Private memory is protected.** Secrets are scanned for before any write,
    memory is encrypted at rest with per-tenant keys, reads and writes are
    audited, and a project can be exported or deleted completely.
11. **Customer data location and retention are fixed (new, 2026-12-16).**
    - **Region:** United States only at launch, in one Railway region. An EU
      region is added only when a paying customer needs it.
    - **Retention:** memory is kept while the organization's account is active,
      until the customer deletes it.
    - **Deletion:** a deletion request or a closed account takes effect within
      30 days, and backups clear within a further 30 days.
    - **Export:** a team can download all of its memory at any time.

The delivery sequence is the
[Organization Roadmap](./PRIOZAR_ORGANIZATION_ROADMAP.md). The design of cloud
memory, the offline copy and its sync rules is in the
[Cloud Memory Revision](./PRIOZAR_CLOUD_MEMORY_REVISION.md).

## Stack Neutrality (new)

Priozar never assumes a language, framework, vendor or package manager. Every
organization uses its own stack and preferences, and every stack is a
first-class one. Priozar ships no organization's standards and no built-in rule
that names a technology. Where Priozar cannot read a stack's files, it reports
"not verified", never "failed". Examples in documentation and tests use neutral
names.

## Canonical Project Model (changed)

Priozar maintains one connected project model rather than separate competing
graphs for governance, domain, design, architecture, traceability, and the
digital twin.

**Governance records** (decisions, work items, evidence, gate results and the
specifications that govern work) are canonical in the repository as tracked,
reviewable Markdown and JSON. **Memory** (learnings, conventions, handoff packs
and onboarding briefs) and the **project registry** are canonical in the
organization's cloud account and mirrored into the repository. A local database
or offline copy may accelerate search, graph traversal, status projections or
offline work only when its state is rebuildable or its operational lifecycle is
explicit. No projection may silently become the sole copy of durable project
knowledge, and a project's identity is its id, held by both the registry and
the repository.

Raw conversations, hidden model reasoning, credentials, provider caches, and
ephemeral run logs are not project memory by default. Promoted knowledge needs
provenance, scope, authority, trust status, lifecycle, and export behavior.

## Human Authority

Priozar may automate deterministic mechanics and coordinate approved agent
work, but automation is not unrestricted autonomy. Humans remain responsible
for goals, strategy, consequential permissions, accepted tradeoffs, and release
authorization.

Model output is a proposal until applicable schema, governance, scope,
approval, validation, and evidence requirements are satisfied. An adapter must
not claim enforcement stronger than the host agent actually supports.

## Relationship to the Future CoJack Labs AI

A separately named CoJack Labs AI may eventually own general conversation,
personal memory, broad research, model routing, cross-application action, and a
visual prompt-to-product workspace. It may consume Priozar whenever technical
project work requires governed context and validation.

Priozar must remain independently installable and usable by humans and any
compatible agent. The future AI must not own a competing copy of canonical
project truth. Product ideas separated from this framework are preserved in
[Separated Future AI Product Portfolio](./SEPARATED_FUTURE_AI_PRODUCT_PORTFOLIO.md).

## Explicit Non-Goals

Priozar is not:

- a general-purpose or personal AI assistant;
- a proprietary model or model-routing product;
- an autonomous software developer;
- a first-party conversational coding agent;
- a hosted-only prompt-to-application platform;
- a visual canvas or IDE;
- the owner of general personal memory, email, messaging, or SaaS actions;
- dependent on one model, provider, agent, or stack. Core and gating never
  require an account or a hosted service; cloud memory and handoff are the
  primary home of shared memory, with a local offline copy.

Priozar may define contracts, governance, and adapters used by those systems
without becoming those systems.

## Architectural Invariants (changed)

1. Priozar remains deterministic, provider-neutral, stack-agnostic and locally
   useful.
2. Project intelligence belongs to the project and its organization, not to
   any AI.
3. The repository root is the canonical boundary for governance records. A
   project's identity is its id.
4. Registration and cross-project access are explicit. The organization's cloud
   registry is primary; a local list is a cache.
5. Knowledge storage, graph relationships, and context resolution are separate
   responsibilities over one project model.
6. Context packets provide minimum complete context, not maximum context.
7. Agents remain replaceable and receive versioned, scoped contracts.
8. Humans govern strategy and consequential authority.
9. Validation and evidence precede completion and release claims.
10. Software, data, and AI engineering remain first-class domains.
11. External products consume supported interfaces and cannot create a second
    source of project truth.
12. Naming changes require a separate compatibility and collision decision.
13. Organizations are isolated: no data crosses a tenant boundary, and Priozar
    ships no organization's standards.
14. Memory is cloud-primary and mirrored to the repository; governance records
    are repository-canonical and projected to the cloud. Neither is the sole
    copy.
15. Code leaves a machine only as derived metadata, only after per-repository
    opt-in.
16. Approvals of memory, standards, exceptions and modes are human acts and are
    not exposed as MCP tools.
17. AI-written memory is untrusted until a person approves it.
18. The CLI works offline from a local copy. Offline changes are kept as
    operations and synced with conflicts surfaced, never lost.
19. Priozar never assumes a language, framework, vendor or package manager.

## Success Test

Priozar succeeds when a human can open a technical repository with any
compatible agent and the project itself can explain what is being attempted,
what is already known and decided, what is affected, which rules apply, what
may change, what evidence is required, and how another participant can continue
without rediscovery.

The framework is not measured by how convincingly it chats. It is measured by
whether technical work remains understandable, governed, portable, verifiable,
and continuous across agents and time.

## Governance (changed)

This document supersedes the Priozar-as-an-AI-operator destination. The
[Organization Roadmap](./PRIOZAR_ORGANIZATION_ROADMAP.md)
governs delivery sequencing from 0.3.0, as 0.x.y phase releases. Historical
plans remain evidence, but they are not implementation authorization when they
conflict with this boundary.

Accounts and cloud synchronization for project work belong to Priozar's
Organization layer. Billing, a personal assistant and general memory remain
outside Priozar.
