# priozar design

Validate, import, list, or show design specifications

Design specifications describe screens, components, tokens, flows, states and responsive behaviour as JSON files, so an AI builds from the approved design. validate checks a file, import and update store it, and check reports which stored specifications are out of date.

## Usage

```text
priozar design validate <file>
priozar design import <file> [--intent <intent-id>]
priozar design update <file>
priozar design list [--type <type>]
priozar design search <query>
priozar design check [--json]
priozar design show <id>
```

## Subcommands

| Subcommand                             | What it does                                                           |
| -------------------------------------- | ---------------------------------------------------------------------- |
| [`validate`](#priozar-design-validate) | Check a design file without storing it                                 |
| [`import`](#priozar-design-import)     | Store a design specification                                           |
| [`update`](#priozar-design-update)     | Replace a stored design specification                                  |
| [`list`](#priozar-design-list)         | List stored designs                                                    |
| [`search`](#priozar-design-search)     | Find designs by text                                                   |
| [`check`](#priozar-design-check)       | Check relationships and whether each design is fresh, stale or unknown |
| [`show`](#priozar-design-show)         | Print one design                                                       |

## What it does to the project

import and update write. The others read.

## priozar design validate

Check a design file without storing it

```text
priozar design validate <file>
```

| Argument | Description                       |
| -------- | --------------------------------- |
| `<file>` | A design specification JSON file. |

**What it does:** Reads only.

## priozar design import

Store a design specification

```text
priozar design import <file> [--intent <intent-id>]
```

| Argument | Description                       |
| -------- | --------------------------------- |
| `<file>` | A design specification JSON file. |

| Switch     | Value         | Required | Description                                                                                      |
| ---------- | ------------- | -------- | ------------------------------------------------------------------------------------------------ |
| `--intent` | `<intent-id>` | no       | Record that the design derives from a registered intent. The id must be an intent specification. |

**What it does:** Writes the specification under .priozar/.

## priozar design update

Replace a stored design specification

```text
priozar design update <file>
```

| Argument | Description              |
| -------- | ------------------------ |
| `<file>` | The revised design file. |

**What it does:** Overwrites the stored specification with the same id.

## priozar design list

List stored designs

```text
priozar design list [--type <type>]
```

| Switch   | Value                                             | Required | Description                |
| -------- | ------------------------------------------------- | -------- | -------------------------- |
| `--type` | screen, component, token, flow, state, responsive | no       | Only designs of this type. |

**What it does:** Reads only.

## priozar design search

Find designs by text

```text
priozar design search <query>
```

| Argument  | Description                      |
| --------- | -------------------------------- |
| `<query>` | Words to search for. Quote them. |

**What it does:** Reads only.

## priozar design check

Check relationships and whether each design is fresh, stale or unknown

```text
priozar design check [--json]
```

| Switch   | Value | Required | Description               |
| -------- | ----- | -------- | ------------------------- |
| `--json` | none  | no       | Print the result as JSON. |

**What it does:** Reads only.

## priozar design show

Print one design

```text
priozar design show <id>
```

| Argument | Description             |
| -------- | ----------------------- |
| `<id>`   | A design id, from list. |

**What it does:** Reads only.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
