# priozar start

Start a task or issue and open a session

Makes a planned task or issue the active work and opens a session for it. Guardrails and the context packet then apply to that work. Only one item can be active at a time.

## Usage

```text
priozar start <task|issue> <id>
```

## Arguments

| Argument | Description                                                    |
| -------- | -------------------------------------------------------------- |
| `<task   | issue>`                                                        | The kind of work item. |
| `<id>`   | The work id printed by add, such as issue.fix-the-footer-link. |

## Examples

```text
priozar start issue issue.fix-the-footer-link
```

## What it does to the project

Writes the active work and a new session under .priozar/state. Selects the doctrines for the session.

## Notes

- A paused item is continued with resume, not start.
- Link a decision with decide --work <id> before done.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
