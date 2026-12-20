# priozar twin

Generate and query the project digital twin

The digital twin is one graph of the project: work, decisions, evidence, strategy, governance, domain, specifications and trace links. generate builds it from the project's state, and show and query read it.

## Usage

```text
priozar twin generate [--json]
priozar twin show [--json]
priozar twin query [--type <type>] [--relationship <name>] [--depth <n>] [--limit <n>] [--json]
```

## Subcommands

| Subcommand                           | What it does                              |
| ------------------------------------ | ----------------------------------------- |
| [`generate`](#priozar-twin-generate) | Rebuild the twin from the project's state |
| [`show`](#priozar-twin-show)         | Print the generated twin                  |
| [`query`](#priozar-twin-query)       | Select nodes and edges from the twin      |

## What it does to the project

generate writes the twin. The others only read.

## priozar twin generate

Rebuild the twin from the project's state

```text
priozar twin generate [--json]
```

| Switch   | Value | Required | Description                               |
| -------- | ----- | -------- | ----------------------------------------- |
| `--json` | none  | no       | Print the result as JSON instead of text. |

**What it does:** Writes the twin projection under .priozar/.

## priozar twin show

Print the generated twin

```text
priozar twin show [--json]
```

| Switch   | Value | Required | Description                               |
| -------- | ----- | -------- | ----------------------------------------- |
| `--json` | none  | no       | Print the result as JSON instead of text. |

**What it does:** Reads only. Run generate first.

## priozar twin query

Select nodes and edges from the twin

```text
priozar twin query [--type <type>] [--relationship <name>] [--depth <n>] [--limit <n>] [--json]
```

| Switch           | Value    | Required | Description                                                                                              |
| ---------------- | -------- | -------- | -------------------------------------------------------------------------------------------------------- |
| `--type`         | `<type>` | no       | Only nodes of this type, such as constitution, domain, strategy or validation-evidence. Can be repeated. |
| `--relationship` | `<name>` | no       | Only edges with this relationship, such as implements. Trace links appear only as edges.                 |
| `--depth`        | `<n>`    | no       | How many edges to follow from the matches.                                                               |
| `--limit`        | `<n>`    | no       | Return at most this many results.                                                                        |
| `--json`         | none     | no       | Print the result as JSON instead of text.                                                                |

**What it does:** Reads only. Run generate first.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
