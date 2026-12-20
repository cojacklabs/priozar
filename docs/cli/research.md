# priozar research

Register research artifacts

Stores a research finding, such as notes on a competitor or a technology, as a specification other commands can find and link.

## Usage

```text
priozar research register <json-file>
priozar research register --schema
```

## Subcommands

| Subcommand                               | What it does                   |
| ---------------------------------------- | ------------------------------ |
| [`register`](#priozar-research-register) | Store a research specification |

## What it does to the project

Writes under .priozar/.

## priozar research register

Store a research specification

```text
priozar research register <json-file>
```

| Argument      | Description                     |
| ------------- | ------------------------------- |
| `<json-file>` | A JSON file inside the project. |

| Switch     | Value | Required | Description                                                                    |
| ---------- | ----- | -------- | ------------------------------------------------------------------------------ |
| `--schema` | none  | no       | Print the JSON Schema for the input file instead of running. It takes no file. |

**What it does:** Writes the research specification under .priozar/.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
