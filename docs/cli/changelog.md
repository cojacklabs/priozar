# priozar changelog

Compile documented bugfix and feature-note decisions into CHANGELOG.md

Two jobs. With a version, --all or nothing it prints Priozar's own release notes, the same as priozar.sh/changelog. With compile it writes your project's decisions into its own CHANGELOG.md.

## Usage

```text
priozar changelog [<version>] [--all] [--json]
priozar changelog compile [--since <git-tag>]
```

## Subcommands

| Subcommand                              | What it does                                     |
| --------------------------------------- | ------------------------------------------------ |
| [`compile`](#priozar-changelog-compile) | Write your project's decisions into CHANGELOG.md |

## Arguments

| Argument    | Description                                                      |
| ----------- | ---------------------------------------------------------------- |
| `<version>` | Optional. One release, such as 0.3.5. The default is the latest. |

## Switches

| Switch   | Value | Required | Description                                                        |
| -------- | ----- | -------- | ------------------------------------------------------------------ |
| `--all`  | none  | no       | Every release, newest first. It cannot be combined with a version. |
| `--json` | none  | no       | Print the result as JSON instead of text.                          |

## Examples

```text
priozar changelog
priozar changelog 0.3.5
priozar changelog --all --json
```

## What it does to the project

Printing release notes reads only. compile writes the project's CHANGELOG.md.

## priozar changelog compile

Write your project's decisions into CHANGELOG.md

```text
priozar changelog compile [--since <git-tag>]
```

| Switch    | Value       | Required | Description                                                           |
| --------- | ----------- | -------- | --------------------------------------------------------------------- |
| `--since` | `<git-tag>` | no       | Include decisions made after this tag. The default is the latest tag. |

**What it does:** Updates CHANGELOG.md with bugfix and feature-note decisions. It fails if the project has no CHANGELOG.md.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
