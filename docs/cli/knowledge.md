# priozar knowledge

List and show intent and research artifacts

Reads the intent and research specifications you registered, and builds a context packet around one of them.

## Usage

```text
priozar knowledge list [--type <intent|research>]
priozar knowledge show <id>
priozar knowledge extract <file>
priozar knowledge context <id>
```

## Subcommands

| Subcommand                              | What it does                                     |
| --------------------------------------- | ------------------------------------------------ |
| [`list`](#priozar-knowledge-list)       | One line per specification                       |
| [`show`](#priozar-knowledge-show)       | Print one specification                          |
| [`extract`](#priozar-knowledge-extract) | Save knowledge entries extracted from a document |
| [`context`](#priozar-knowledge-context) | Build a context packet around one specification  |

## What it does to the project

extract writes to the knowledge store. The others only read.

## priozar knowledge list

One line per specification

```text
priozar knowledge list [--type <intent|research>]
```

| Switch   | Value            | Required | Description     |
| -------- | ---------------- | -------- | --------------- |
| `--type` | intent, research | no       | Only this type. |

**What it does:** Reads only.

## priozar knowledge show

Print one specification

```text
priozar knowledge show <id>
```

| Argument | Description      |
| -------- | ---------------- |
| `<id>`   | An id from list. |

**What it does:** Reads only.

## priozar knowledge extract

Save knowledge entries extracted from a document

```text
priozar knowledge extract <file>
```

| Argument | Description                    |
| -------- | ------------------------------ |
| `<file>` | A document inside the project. |

**What it does:** Saves the extracted entries in the project's knowledge store and prints them as JSON. It does not change the document.

## priozar knowledge context

Build a context packet around one specification

```text
priozar knowledge context <id>
```

| Argument | Description         |
| -------- | ------------------- |
| `<id>`   | A specification id. |

**What it does:** Reads only.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
