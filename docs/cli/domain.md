# priozar domain

Manage domain concepts and domain checks

The domain artifact records the project's concepts, their relationships and the invariants that must stay true. check evaluates the invariants.

## Usage

```text
priozar domain init
priozar domain list
priozar domain show <id>
priozar domain check
```

## Subcommands

| Subcommand                       | What it does                      |
| -------------------------------- | --------------------------------- |
| [`init`](#priozar-domain-init)   | Create an empty domain artifact   |
| [`list`](#priozar-domain-list)   | One line per concept: id and name |
| [`show`](#priozar-domain-show)   | Print one concept as JSON         |
| [`check`](#priozar-domain-check) | Evaluate the domain invariants    |

## What it does to the project

init writes the domain artifact. The others only read.

## priozar domain init

Create an empty domain artifact

```text
priozar domain init
```

**What it does:** Writes an empty domain artifact. It overwrites an existing one.

## priozar domain list

One line per concept: id and name

```text
priozar domain list
```

**What it does:** Reads only. Needs init first.

## priozar domain show

Print one concept as JSON

```text
priozar domain show <id>
```

| Argument | Description                |
| -------- | -------------------------- |
| `<id>`   | The concept id, from list. |

**What it does:** Reads only. Fails with a not-found status for an unknown id.

## priozar domain check

Evaluate the domain invariants

```text
priozar domain check
```

**What it does:** Reads only. Prints each evaluation as JSON. Exits with a conflict status when an invariant is violated.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
