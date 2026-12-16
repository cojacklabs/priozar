# Priozar Organization Roadmap

Status: Authoritative delivery sequence from 0.3.0. **Replacement approved on
2026-12-16, pending the North-Star text:** the owner approved the reordered
36-phase roadmap in the
[Cloud Memory Revision Draft](./PRIOZAR_CLOUD_MEMORY_REVISION_DRAFT.md). It
takes effect when the
[proposed North-Star](./PRIOZAR_FRAMEWORK_NORTH_STAR_PROPOSED.md) is approved.
Established: 2026-12-16
Governs: the Organization layer in the
[Priozar Framework North-Star](./PRIOZAR_FRAMEWORK_NORTH_STAR.md)
Starting point: 0.2.0, the power-user profile (release candidate on `dev`)

## Objective

Let a development team set up an organization account on priozar.sh, connect
its tools, and have people and AI agents work from one importance-ranked queue
of feature requests, bug reports and priorities, across several projects, each
with its own strategy. Local use with no account keeps working throughout.

## Decisions behind this plan

Agreed with the project owner on 2026-12-16:

1. **Accounts and sync move into Priozar** as an optional Organization layer.
   The future CoJack Labs AI keeps billing, a personal assistant and general
   memory.
2. **"Scheduled tasks" means an importance-ranked work queue.** Timed or
   recurring jobs are not part of this plan.
3. **Private code is read narrowly:** a read-only GitHub App, opt-in per
   repository, storing derived metadata and never source code.
4. **No organization's standards ship.** CoJack Labs' standards are data in
   the CoJack Labs organization, like any other tenant's.
5. **Each phase ships as its own release.** The first phase of a minor ships
   as `0.x.0`, and each later phase as `0.x.1`, `0.x.2` and so on. A minor is
   complete when its last phase ships.

## Rules for every phase release

A phase is released only when:

- its tests pass, `gate check` passes and the changelog names it;
- a decision is recorded for it in Priozar;
- project state written by an older patch still loads (no breaking state
  change inside a minor; a needed one waits for the next minor, with a
  migration);
- new behavior that changes what existing users see is additive or off by
  default;
- the owner performs the publish and tag steps in the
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
- **Release volume.** Five public packages are published by hand today.
  About thirty phase releases make that a burden; automate the publish in CI
  behind an owner approval, or publish only the packages that changed.
- **Hosted compatibility.** A CLI patch must not require a newer hosted
  service. The CLI and the service negotiate a protocol version, and a phase
  never raises the minimum in a patch.
- **The internal range check** in the release workflow needs updating for each
  version, so the version bump should be scripted.
- **From 1.0**, features return to minors and patches to fixes.

## 0.2.0: Personal profile (ready)

The user profile, `audit`, strict `done`, and the three review fixes. Before
release it carries the neutral-example fix and a test that fails if any
built-in standard ships. The owner publishes it.

## 0.3: Prioritized work, locally

Goal: requests and work rank by importance with an explanation, with no
account.

| Release | Phase                  | Includes                                                                                                                                                                                       |
| ------- | ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.3.0   | Request record         | A `request` entity: source, kind (feature, bug, question), title, body, reporter signals, status. `request add`, `list`, `show`. Stored as files in the repository, with a state schema entry. |
| 0.3.1   | Importance model       | Adds severity and demand to the existing strategy factors. A deterministic score with a written explanation. Strategy assessments accept request ids.                                          |
| 0.3.2   | Ranked queue           | `priozar queue` orders requests and work by score, with `--explain` and `--json`.                                                                                                              |
| 0.3.3   | Per-person priorities  | Each team member's priorities as an overlay. `queue --for <person>`. Conflicts between people are shown, not hidden.                                                                           |
| 0.3.4   | Queue in the local MCP | Read tools for the queue and requests, and one write tool to add a request. No approval tools.                                                                                                 |

## 0.4: Several projects, own strategies

Goal: manage many projects at once without mixing their rules.

| Release | Phase                  | Includes                                                                                                                         |
| ------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 0.4.0   | Project strategy       | A per-project strategy and behavior setting (for example stability first or ship fast) that changes the weights used in ranking. |
| 0.4.1   | Portfolio read model   | `priozar portfolio` summarizes registered projects: status, queue head and risks. Only explicitly registered projects are read.  |
| 0.4.2   | Cross-project queue    | One ranking over several projects, using each project's own weights, with a per-project cap. It never edits another repository.  |
| 0.4.3   | Portfolio in local MCP | Portfolio tools with an allowlist of projects the person chose.                                                                  |

## 0.5: Standards in layers

Goal: standards belong to the right owner and never leak between tenants.

| Release | Phase                     | Includes                                                                                                                                                                      |
| ------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.5.0   | Layer model               | Built-in, organization, user and project layers with a fixed precedence. The 0.2 project copy migrates in place.                                                              |
| 0.5.1   | Organization profile file | An organization profile as a file or a Git repository that members import read-only. Approval stays a terminal act.                                                           |
| 0.5.2   | Layer-aware audit         | The project records its organization. `audit` and status name the layer each rule came from.                                                                                  |
| 0.5.3   | Isolation guarantees      | Tests that no layer is shown outside its organization, and that Priozar ships none. CoJack Labs' standards are published as that organization's own profile, outside Priozar. |

## 0.6: Connectors, locally

Goal: prove the connector model on the user's own machine before any hosting.

| Release | Phase              | Includes                                                                                                                                             |
| ------- | ------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.6.0   | Connector contract | A read-only connector interface: capabilities, rate limits, provenance and an audit record of what was read. Fixtures and tests; no network in Core. |
| 0.6.1   | GitHub reader      | Reads issues and pull requests with the user's own token from the credential store, and turns them into requests.                                    |
| 0.6.2   | Featurebase reader | Reads feature requests and votes, mapping votes to demand.                                                                                           |
| 0.6.3   | `requests sync`    | Idempotent sync with deduplication, links from requests to work, and a log of every read.                                                            |
| 0.6.4   | Code facts         | Optional, opt-in derived facts about a repository (structure, dependencies, tests). Never source text.                                               |

## 0.7: Organization cloud (alpha)

Goal: the hosted account. The service deploys on its own schedule; these
releases ship the matching client and contracts. Builds on the existing hosting
decisions (Railway, WorkOS AuthKit, `memory.priozar.sh`).

| Release | Phase                      | Includes                                                                                                                                                                                                 |
| ------- | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 0.7.0   | Tenant model               | Organization isolation designed and tested first: an organization id on every record, row-level separation, data location, retention, export and deletion decided, and the five open WorkOS checks done. |
| 0.7.1   | Accounts and organizations | WorkOS AuthKit organizations, MCP sign-in for clients, and the signed-in endpoint.                                                                                                                       |
| 0.7.2   | GitHub App                 | Read-only, opt-in per repository, derived data only.                                                                                                                                                     |
| 0.7.3   | Featurebase and the inbox  | Webhooks into a hosted request inbox for the organization.                                                                                                                                               |
| 0.7.4   | Organization MCP tools     | `list_requests`, `prioritized_queue`, `org_standards` and `claim_work`, all scoped to one organization. Claims only; no approvals.                                                                       |
| 0.7.5   | Opt-in progress sync       | Progress metadata only, per project and opt-in, with a dashboard, an audit log, export and deletion.                                                                                                     |

## 0.8: Team operations

| Release | Phase               | Includes                                                                                                |
| ------- | ------------------- | ------------------------------------------------------------------------------------------------------- |
| 0.8.0   | Members and roles   | Owner, admin, member and read-only roles. Per-member priorities held in the account.                    |
| 0.8.1   | Shared claims       | Claims and leases across people and agents, extending the existing orchestration leases.                |
| 0.8.2   | Team dashboard      | A multi-project view of the ranked queue and progress.                                                  |
| 0.8.3   | Approvals for teams | Organization admins approve standards and exceptions in the signed-in web app. Still never an MCP tool. |
| 0.8.4   | Hardening           | SSO through WorkOS, audit export and retention controls.                                                |

## Dependencies

```text
0.2 profile -> 0.5 layers -> 0.7 org profile in the cloud
0.3 requests + ranking -> 0.4 portfolio -> 0.8 team views
0.6 connectors (local) -> 0.7 hosted connectors
0.7.0 tenant model -> every later hosted phase
```

## Open items

- Whether to automate publishing (see the versioning note) and whether to keep
  the five packages in lockstep or version them independently.
- Each phase becomes a Priozar feature and phase with tasks when it is
  scheduled, with a strategy assessment first. This document is the plan, not
  authorization to implement a phase.
- Billing and plans are out of scope here.
