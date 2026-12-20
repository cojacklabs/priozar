# priozar schemas

List and inspect JSON input schemas

Shows the JSON Schema for every input file a Priozar command reads, so an AI can write a valid file. The same schemas validate the input at run time.

## Usage

```text
priozar schemas list
priozar schemas show <id>
```

## Subcommands

| Subcommand                      | What it does                    |
| ------------------------------- | ------------------------------- |
| [`list`](#priozar-schemas-list) | List every schema id            |
| [`show`](#priozar-schemas-show) | Print one schema as JSON Schema |

## What it does to the project

Reads only.

## Notes

- Several commands print their own schema with --schema, such as intent assess --schema.

## priozar schemas list

List every schema id

```text
priozar schemas list
```

**What it does:** Reads only.

## priozar schemas show

Print one schema as JSON Schema

```text
priozar schemas show <id>
```

| Argument | Description             |
| -------- | ----------------------- |
| `<id>`   | A schema id, from list. |

**What it does:** Reads only.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
