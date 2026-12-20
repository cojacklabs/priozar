# priozar attach

Initialize and register a project

Sets up Priozar in a project folder and registers the project globally, so it appears in projects list and can be reached by name with use. This is the usual way to adopt Priozar. Use init only for a local-only installation.

## Usage

```text
priozar attach <path> [--dry-run [--json]]
```

## Arguments

| Argument | Description                       |
| -------- | --------------------------------- |
| `<path>` | The project folder, such as $PWD. |

## Switches

| Switch      | Value | Required | Description                                                             |
| ----------- | ----- | -------- | ----------------------------------------------------------------------- |
| `--dry-run` | none  | no       | Show what attach would do and any conflicts, without changing anything. |
| `--json`    | none  | no       | With --dry-run, print the plan as JSON.                                 |

## Examples

```text
priozar attach "$PWD" --dry-run
priozar attach "$PWD"
```

## What it does to the project

Creates .priozar/ in the project and adds the project to your global registry. A conflict stops it before anything is written.

## Notes

- Exit status is a conflict status when attach finds a conflict.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
