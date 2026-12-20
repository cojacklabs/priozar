# priozar resume

Resume paused work and open a new session

Continues a paused task or issue by making it the active work again and opening a new session.

## Usage

```text
priozar resume <task|issue> <id>
```

## Arguments

| Argument | Description         |
| -------- | ------------------- |
| `<task   | issue>`             | The kind of work item. |
| `<id>`   | The paused work id. |

## Examples

```text
priozar resume issue issue.fix-the-footer-link
```

## What it does to the project

Makes the item active and writes a new session under .priozar/state.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
