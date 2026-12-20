# priozar help

Show this command reference

Shows help. Every command also answers --help. With a command name it shows that command's help, and with a subcommand too, that subcommand's.

## Usage

```text
priozar help
priozar help <command> [<subcommand>]
priozar help --all
priozar <command> [<subcommand>] --help
```

## Arguments

| Argument       | Description                             |
| -------------- | --------------------------------------- |
| `<command>`    | Optional. A command, such as status.    |
| `<subcommand>` | Optional. A subcommand, such as assess. |

## Switches

| Switch  | Value | Required | Description                                       |
| ------- | ----- | -------- | ------------------------------------------------- |
| `--all` | none  | no       | Print the complete command reference in one page. |

## Examples

```text
priozar help strategy
priozar help strategy assess
priozar help --all
```

## What it does to the project

Reads only.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
