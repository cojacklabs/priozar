# priozar tui

Deprecated compatibility alias for status

tui no longer starts an interactive screen. It prints the same output as status and a deprecation notice. Use status instead. Interactive use moves to the separate Priozar Agent.

## Usage

```text
priozar tui [--snapshot] [--view <view>] [--no-color]
```

## Switches

| Switch       | Value    | Required | Description                                                                                                                                                                                                                                                           |
| ------------ | -------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `--snapshot` | none     | no       | Print the legacy snapshot heading, for old automation.                                                                                                                                                                                                                |
| `--view`     | `<view>` | no       | An old view name. It maps onto status: work, active-work, features, issues and tasks show the work view, next shows the next view, and every other legacy name (dashboard, decisions, context, specifications, doctrines, agents, health, summary) shows the summary. |
| `--no-color` | none     | no       | Kept for old automation. It has no effect.                                                                                                                                                                                                                            |

## What it does to the project

Reads project state. Changes nothing.

## Notes

- Deprecated. Run priozar status instead.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
