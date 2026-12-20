# priozar memory

List and show the project memory items

Reads the project's memory items: durable learnings, conventions, how-tos and gotchas kept as files in .priozar/memory/, such as memory.use-short-steps.json. A file this Priozar cannot read is listed as skipped, with the reason.

## Usage

```text
priozar memory list [--json]
priozar memory show <id>
```

## Subcommands

| Subcommand                     | What it does                                         |
| ------------------------------ | ---------------------------------------------------- |
| [`list`](#priozar-memory-list) | One line per item: id, status, kind, scope and title |
| [`show`](#priozar-memory-show) | Print one item as JSON                               |

## What it does to the project

Reads only. These commands never change an item or the project. Adding items arrives in 0.3.7.

## Notes

- Exit status 0 on success, 2 for a usage error, not-found for an unknown id.

## priozar memory list

One line per item: id, status, kind, scope and title

```text
priozar memory list [--json]
```

| Switch   | Value | Required | Description                       |
| -------- | ----- | -------- | --------------------------------- |
| `--json` | none  | no       | Print { items, skipped } as JSON. |

**What it does:** Reads only.

## priozar memory show

Print one item as JSON

```text
priozar memory show <id>
```

| Argument | Description                                  |
| -------- | -------------------------------------------- |
| `<id>`   | The item id, such as memory.use-short-steps. |

**What it does:** Reads only. Fails with a not-found status for an unknown id.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
