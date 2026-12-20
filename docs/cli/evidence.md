# priozar evidence

Inspect persisted validation evidence and readiness

Shows the results that gate check recorded. list shows every result as audit history. summary shows what currently counts toward readiness: the latest conclusive required result for each gate, any blockers, and which result replaced which.

## Usage

```text
priozar evidence list [--json]
priozar evidence summary [--json]
```

## Subcommands

| Subcommand                             | What it does                                         |
| -------------------------------------- | ---------------------------------------------------- |
| [`list`](#priozar-evidence-list)       | Every recorded gate result, as history               |
| [`summary`](#priozar-evidence-summary) | What counts toward readiness now, and what blocks it |

## What it does to the project

Reads only.

## priozar evidence list

Every recorded gate result, as history

```text
priozar evidence list [--json]
```

| Switch   | Value | Required | Description                               |
| -------- | ----- | -------- | ----------------------------------------- |
| `--json` | none  | no       | Print the result as JSON instead of text. |

**What it does:** Reads only.

## priozar evidence summary

What counts toward readiness now, and what blocks it

```text
priozar evidence summary [--json]
```

| Switch   | Value | Required | Description                               |
| -------- | ----- | -------- | ----------------------------------------- |
| `--json` | none  | no       | Print the result as JSON instead of text. |

**What it does:** Reads only.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
