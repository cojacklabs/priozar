# priozar workflow

Start, inspect, and advance workflow runs

A workflow is an ordered set of stages for one kind of work, such as feature development or a bug fix. start begins a run, advance moves it to the next stage, and handoff stores what one stage passes to the next.

## Usage

```text
priozar workflow start <id> <kind>
priozar workflow list
priozar workflow show <id>
priozar workflow advance <id> [--skip-optional]
priozar workflow handoff <json-file>
priozar workflow handoff --schema
```

## Subcommands

| Subcommand                             | What it does                         |
| -------------------------------------- | ------------------------------------ |
| [`start`](#priozar-workflow-start)     | Begin a workflow run                 |
| [`list`](#priozar-workflow-list)       | List every run as JSON               |
| [`show`](#priozar-workflow-show)       | Print one run                        |
| [`advance`](#priozar-workflow-advance) | Move a run to its next stage         |
| [`handoff`](#priozar-workflow-handoff) | Store the handoff between two stages |

## What it does to the project

start, advance and handoff write. list and show read.

## priozar workflow start

Begin a workflow run

```text
priozar workflow start <id> <kind>
```

| Argument | Description                                                                                                                              |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `<id>`   | A name for this run.                                                                                                                     |
| `<kind>` | feature-development, bug-fix, research, design-create, design-critique, architecture-change, data-change, security-change or validation. |

**What it does:** Writes the run and makes sure the agent contract exists.

## priozar workflow list

List every run as JSON

```text
priozar workflow list
```

**What it does:** Reads only.

## priozar workflow show

Print one run

```text
priozar workflow show <id>
```

| Argument | Description |
| -------- | ----------- |
| `<id>`   | A run id.   |

**What it does:** Reads only.

## priozar workflow advance

Move a run to its next stage

```text
priozar workflow advance <id> [--skip-optional]
```

| Argument | Description |
| -------- | ----------- |
| `<id>`   | A run id.   |

| Switch            | Value | Required | Description                            |
| ----------------- | ----- | -------- | -------------------------------------- |
| `--skip-optional` | none  | no       | Skip the next stage if it is optional. |

**What it does:** Updates the run.

## priozar workflow handoff

Store the handoff between two stages

```text
priozar workflow handoff <json-file>
```

| Argument      | Description                     |
| ------------- | ------------------------------- |
| `<json-file>` | A JSON file inside the project. |

| Switch     | Value | Required | Description                                                                    |
| ---------- | ----- | -------- | ------------------------------------------------------------------------------ |
| `--schema` | none  | no       | Print the JSON Schema for the input file instead of running. It takes no file. |

**What it does:** Writes the handoff under .priozar/.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
