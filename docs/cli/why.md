# priozar why

Search decision rationale

Finds recorded decisions and shows their reasoning, so you can learn why something is the way it is before changing it. Give a query, a work item, or ask for history.

## Usage

```text
priozar why --query <text> [--work <work-id>] [--history] [--limit <count>]
priozar why --work <work-id>
priozar why --history
```

## Switches

| Switch      | Value       | Required | Description                                               |
| ----------- | ----------- | -------- | --------------------------------------------------------- |
| `--query`   | `<text>`    | no       | Words to search for in decisions and their keywords.      |
| `--work`    | `<work-id>` | no       | Only decisions linked to this work item. Can be repeated. |
| `--history` | none        | no       | Include decisions that a later decision replaced.         |
| `--limit`   | `<count>`   | no       | Show at most this many matches. The default is 10.        |

## Examples

```text
priozar why --query "memory schema"
priozar why --work issue.memory-item-schema-0-3-5
```

## What it does to the project

Reads decisions. Changes nothing.

## Notes

- Give at least one of --query, --work or --history.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
