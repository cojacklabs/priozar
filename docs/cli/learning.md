# priozar learning

Record hypotheses, experiments, and product evidence

Keeps the product learning loop: a hypothesis says what you expect and how you will measure it, an experiment tests one or more hypotheses, and evidence records what you found.

## Usage

```text
priozar learning hypothesis add --statement <text> --expected-outcome <text> --metric <text> --target <text> [--work <work-id>]
priozar learning hypothesis list [--status <status>]
priozar learning hypothesis show <id>
priozar learning hypothesis status <id> --status <status>
priozar learning experiment add --hypothesis <id> [--hypothesis <id> ...] --method <text>
priozar learning experiment list [--status <status>]
priozar learning experiment show <id>
priozar learning experiment complete <id>
priozar learning evidence add --kind <kind> --summary <text> --source <text> [--experiment <id>] [--hypothesis <id>] [--work <work-id>]
priozar learning evidence list [--kind <kind>]
priozar learning evidence show <id>
```

## Subcommands

| Subcommand                                   | What it does                             |
| -------------------------------------------- | ---------------------------------------- |
| [`hypothesis`](#priozar-learning-hypothesis) | Add, list, show and change hypotheses    |
| [`experiment`](#priozar-learning-experiment) | Add, list, show and complete experiments |
| [`evidence`](#priozar-learning-evidence)     | Add, list and show evidence              |

## What it does to the project

add, status and complete write under .priozar/. The others read.

## Notes

- Each value that starts with -- is read as a switch.

## priozar learning hypothesis

Add, list, show and change hypotheses

```text
priozar learning hypothesis add --statement <text> --expected-outcome <text> --metric <text> --target <text> [--work <work-id>]
priozar learning hypothesis list [--status <status>]
priozar learning hypothesis show <id>
priozar learning hypothesis status <id> --status <status>
```

| Switch               | Value                                 | Required | Description                                     |
| -------------------- | ------------------------------------- | -------- | ----------------------------------------------- |
| `--statement`        | `<text>`                              | no       | add: what you believe.                          |
| `--expected-outcome` | `<text>`                              | no       | add: what you expect to happen.                 |
| `--metric`           | `<text>`                              | no       | add: how you will measure it.                   |
| `--target`           | `<text>`                              | no       | add: the value that counts as success.          |
| `--work`             | `<work-id>`                           | no       | add: the work item it relates to.               |
| `--status`           | proposed, testing, confirmed, refuted | no       | list: only this status. status: the new status. |

**What it does:** add and status write. list and show read.

## priozar learning experiment

Add, list, show and complete experiments

```text
priozar learning experiment add --hypothesis <id> [--hypothesis <id> ...] --method <text>
priozar learning experiment list [--status <status>]
priozar learning experiment show <id>
priozar learning experiment complete <id>
```

| Switch         | Value                                  | Required | Description                                              |
| -------------- | -------------------------------------- | -------- | -------------------------------------------------------- |
| `--hypothesis` | `<id>`                                 | no       | add: a hypothesis the experiment tests. Can be repeated. |
| `--method`     | `<text>`                               | no       | add: how the experiment runs.                            |
| `--status`     | planned, running, completed, abandoned | no       | list: only this status.                                  |

**What it does:** add and complete write. list and show read.

## priozar learning evidence

Add, list and show evidence

```text
priozar learning evidence add --kind <kind> --summary <text> --source <text> [--experiment <id>] [--hypothesis <id>] [--work <work-id>]
priozar learning evidence list [--kind <kind>]
priozar learning evidence show <id>
```

| Switch         | Value                                                                                                                                  | Required | Description                                       |
| -------------- | -------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------- |
| `--kind`       | analytics, beta-feedback, support-ticket, bug-report, usability-study, experiment-result, performance-metric, interview, ai-evaluation | no       | add: what kind of evidence. list: only this kind. |
| `--summary`    | `<text>`                                                                                                                               | no       | add: what the evidence says.                      |
| `--source`     | `<text>`                                                                                                                               | no       | add: where it came from.                          |
| `--experiment` | `<id>`                                                                                                                                 | no       | add: the experiment it belongs to.                |
| `--hypothesis` | `<id>`                                                                                                                                 | no       | add: the hypothesis it bears on.                  |
| `--work`       | `<work-id>`                                                                                                                            | no       | add: the work item it relates to.                 |

**What it does:** add writes. list and show read.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
