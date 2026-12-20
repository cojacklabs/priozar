# priozar constitution

Manage project constitution rules and governance checks

A constitution is the project's short list of rules that protect approved intent, each with a strength (MUST, MUST_NOT, SHOULD or SHOULD_NOT) and an enforcement (advisory, managed or hard). check tests an objective against them before you start work.

## Usage

```text
priozar constitution init
priozar constitution list
priozar constitution show <id>
priozar constitution check <objective>
```

## Subcommands

| Subcommand                             | What it does                                 |
| -------------------------------------- | -------------------------------------------- |
| [`init`](#priozar-constitution-init)   | Create the default constitution              |
| [`list`](#priozar-constitution-list)   | One line per rule: id, enforcement and title |
| [`show`](#priozar-constitution-show)   | Print one rule as JSON                       |
| [`check`](#priozar-constitution-check) | Test an objective against the rules          |

## What it does to the project

init writes the constitution. The others only read.

## priozar constitution init

Create the default constitution

```text
priozar constitution init
```

**What it does:** Writes a constitution with one rule, no silent drift. It overwrites an existing constitution.

## priozar constitution list

One line per rule: id, enforcement and title

```text
priozar constitution list
```

**What it does:** Reads only. Needs init first.

## priozar constitution show

Print one rule as JSON

```text
priozar constitution show <id>
```

| Argument | Description             |
| -------- | ----------------------- |
| `<id>`   | The rule id, from list. |

**What it does:** Reads only. Fails with a not-found status for an unknown id.

## priozar constitution check

Test an objective against the rules

```text
priozar constitution check <objective>
```

| Argument      | Description                                    |
| ------------- | ---------------------------------------------- |
| `<objective>` | What you plan to do, in a few words. Quote it. |

**What it does:** Reads only. Prints each rule's evaluation as JSON. Exits with a conflict status when a rule blocks the objective.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
