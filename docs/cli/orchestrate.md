# priozar orchestrate

Coordinate concurrent agent assignments and scoped leases

Lets several AI agents work on one project at once without colliding. plan builds the queue, ready shows what can start, and claim gives one agent an exclusive lease on a file scope, in its own Git worktree. Read-only claims never block writers.

## Usage

```text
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

## Subcommands

| Subcommand                                      | What it does                                         |
| ----------------------------------------------- | ---------------------------------------------------- |
| [`plan`](#priozar-orchestrate-plan)             | Build the work queue                                 |
| [`status`](#priozar-orchestrate-status)         | Show plan, assignments and leases                    |
| [`ready`](#priozar-orchestrate-ready)           | List work that can start now, in order               |
| [`claim`](#priozar-orchestrate-claim)           | Lease a work item for an agent                       |
| [`handoff`](#priozar-orchestrate-handoff)       | Record an agent's handoff for an assignment          |
| [`release`](#priozar-orchestrate-release)       | End an assignment and free its lease                 |
| [`approve`](#priozar-orchestrate-approve)       | Approve a human gate                                 |
| [`prioritize`](#priozar-orchestrate-prioritize) | Set a 0 to 100 scheduling priority                   |
| [`explain`](#priozar-orchestrate-explain)       | Show why a work item is ordered and claimed as it is |

## What it does to the project

plan, claim, handoff, release, approve and prioritize write under .priozar/orchestration/. status, ready and explain read.

## priozar orchestrate plan

Build the work queue

```text
priozar orchestrate plan [json-file]
```

| Argument      | Description                                                                                              |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| `[json-file]` | Optional. An explicit dependency graph. Without it, plan uses the project's incomplete tasks and issues. |

| Switch     | Value | Required | Description                                                                    |
| ---------- | ----- | -------- | ------------------------------------------------------------------------------ |
| `--schema` | none  | no       | Print the JSON Schema for the input file instead of running. It takes no file. |

**What it does:** Writes the plan under .priozar/orchestration/.

## priozar orchestrate status

Show plan, assignments and leases

```text
priozar orchestrate status
```

**What it does:** Reads only.

## priozar orchestrate ready

List work that can start now, in order

```text
priozar orchestrate ready
```

**What it does:** Reads only. Order: human pinning, release impact, downstream unlocks, risk, explicit priority, then age.

## priozar orchestrate claim

Lease a work item for an agent

```text
priozar orchestrate claim <work-id> --agent <id> [--role <role>] [--read-only] [--ttl <minutes>]
```

| Argument    | Description         |
| ----------- | ------------------- |
| `<work-id>` | A task or issue id. |

| Switch        | Value                                                                             | Required | Description                                              |
| ------------- | --------------------------------------------------------------------------------- | -------- | -------------------------------------------------------- |
| `--agent`     | `<id>`                                                                            | yes      | The agent taking the work.                               |
| `--role`      | product, architecture, design, frontend, backend, security, qa, research, general | no       | The role the agent plays. It shapes the context it gets. |
| `--read-only` | none                                                                              | no       | Claim for reading only. It does not block writers.       |
| `--ttl`       | `<minutes>`                                                                       | no       | How long the lease lasts.                                |

**What it does:** A write claim takes an exclusive scope lease and an isolated Git worktree, and writes an assignment packet.

## priozar orchestrate handoff

Record an agent's handoff for an assignment

```text
priozar orchestrate handoff <assignment-id> <json-file>
```

| Argument          | Description                     |
| ----------------- | ------------------------------- |
| `<assignment-id>` | The assignment.                 |
| `<json-file>`     | A JSON file inside the project. |

| Switch     | Value | Required | Description                                                                    |
| ---------- | ----- | -------- | ------------------------------------------------------------------------------ |
| `--schema` | none  | no       | Print the JSON Schema for the input file instead of running. It takes no file. |

**What it does:** Writes the handoff under .priozar/orchestration/.

## priozar orchestrate release

End an assignment and free its lease

```text
priozar orchestrate release <assignment-id>
```

| Argument          | Description     |
| ----------------- | --------------- |
| `<assignment-id>` | The assignment. |

**What it does:** Frees the lease.

## priozar orchestrate approve

Approve a human gate

```text
priozar orchestrate approve <gate-id> [--by <actor>]
```

| Argument    | Description         |
| ----------- | ------------------- |
| `<gate-id>` | A gate from status. |

| Switch | Value     | Required | Description                                   |
| ------ | --------- | -------- | --------------------------------------------- |
| `--by` | `<actor>` | no       | Who approves. The default is your login name. |

**What it does:** Records the approval.

## priozar orchestrate prioritize

Set a 0 to 100 scheduling priority

```text
priozar orchestrate prioritize <work-id> <0-100>
```

| Argument    | Description                      |
| ----------- | -------------------------------- |
| `<work-id>` | A work item in the plan.         |
| `<0-100>`   | The priority. Higher goes first. |

**What it does:** A narrow tiebreaker for work already in the plan. It is separate from strategy assess.

## priozar orchestrate explain

Show why a work item is ordered and claimed as it is

```text
priozar orchestrate explain <work-id>
```

| Argument    | Description  |
| ----------- | ------------ |
| `<work-id>` | A work item. |

**What it does:** Reads only. Reports whether the assignment context is fresh, stale or unavailable.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
