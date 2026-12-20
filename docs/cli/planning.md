# priozar planning

Inspect generated planning artifacts and freshness

Works with the planning documents that intent assess drafts: feature briefs, technical plans, design briefs, user stories and acceptance criteria. handoff turns one into a task for an AI to build.

## Usage

```text
priozar planning list [--source <intent.json>]
priozar planning show <kind> [--source <intent.json>]
priozar planning handoff <kind> --phase <phase-id> --include <pattern>
```

## Subcommands

| Subcommand                             | What it does                                       |
| -------------------------------------- | -------------------------------------------------- |
| [`list`](#priozar-planning-list)       | List planning documents and whether they are fresh |
| [`show`](#priozar-planning-show)       | Print one planning document                        |
| [`handoff`](#priozar-planning-handoff) | Create a task from a planning document             |

## What it does to the project

handoff writes a task. list and show read.

## priozar planning list

List planning documents and whether they are fresh

```text
priozar planning list [--source <intent.json>]
```

| Switch     | Value           | Required | Description                                                  |
| ---------- | --------------- | -------- | ------------------------------------------------------------ |
| `--source` | `<intent.json>` | no       | Compare against this intent file, to report stale documents. |

**What it does:** Reads only.

## priozar planning show

Print one planning document

```text
priozar planning show <kind> [--source <intent.json>]
```

| Argument | Description                                                                            |
| -------- | -------------------------------------------------------------------------------------- |
| `<kind>` | One of feature-brief, technical-plan, design-brief, user-stories, acceptance-criteria. |

| Switch     | Value           | Required | Description                       |
| ---------- | --------------- | -------- | --------------------------------- |
| `--source` | `<intent.json>` | no       | Compare against this intent file. |

**What it does:** Reads only.

## priozar planning handoff

Create a task from a planning document

```text
priozar planning handoff <kind> --phase <phase-id> --include <pattern>
```

| Argument | Description                                                                            |
| -------- | -------------------------------------------------------------------------------------- |
| `<kind>` | One of feature-brief, technical-plan, design-brief, user-stories, acceptance-criteria. |

| Switch      | Value        | Required | Description                        |
| ----------- | ------------ | -------- | ---------------------------------- |
| `--phase`   | `<phase-id>` | yes      | The phase that will hold the task. |
| `--include` | `<pattern>`  | yes      | The file scope of the task.        |

**What it does:** Writes a planned task to .priozar/state/work.json. The document must exist: run intent assess --persist first.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
