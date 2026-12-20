# priozar status

Show concise project status and relevant next commands

Shows where the project stands: the active work item, how much work is planned, blocked and completed, and the commands that make sense next. Run it at the start of a session.

## Usage

```text
priozar status [--json] [--view <summary|work|next>]
```

## Switches

| Switch   | Value               | Required | Description                                                                                                   |
| -------- | ------------------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| `--json` | none                | no       | Print the result as JSON instead of text.                                                                     |
| `--view` | summary, work, next | no       | summary (default) shows the whole picture, work lists the work items, next shows only the suggested commands. |

## Examples

```text
priozar status
priozar status --view next
priozar status --json
```

## What it does to the project

Reads project state. Changes nothing.

## Notes

- Running priozar with no command shows the same status.
- priozar tui is a deprecated alias for status.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
