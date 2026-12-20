# priozar migrate

Back up and migrate a legacy Priozar installation

Moves a project that still uses the older AutoForge layout onto the current state model, with a full backup first. Run migrate, then migrate brand, which moves the state folder to .priozar/. Always preview with --dry-run.

## Usage

```text
priozar migrate [--dry-run] [--json]
priozar migrate brand [--dry-run] [--json]
```

## Subcommands

| Subcommand                        | What it does                  |
| --------------------------------- | ----------------------------- |
| [`brand`](#priozar-migrate-brand) | Move .autoforge/ to .priozar/ |

## Switches

| Switch      | Value | Required | Description                               |
| ----------- | ----- | -------- | ----------------------------------------- |
| `--dry-run` | none  | no       | Show the plan without changing anything.  |
| `--json`    | none  | no       | Print the result as JSON instead of text. |

## Examples

```text
priozar migrate --dry-run
priozar migrate
priozar migrate brand --dry-run
priozar migrate brand
```

## What it does to the project

Rewrites the project's state folder, after saving a full backup beside it. With --dry-run it changes nothing.

## Notes

- A folder named autoforge/ without the AutoForge package file is left alone.

## priozar migrate brand

Move .autoforge/ to .priozar/

```text
priozar migrate brand [--dry-run] [--json]
```

| Switch      | Value | Required | Description                               |
| ----------- | ----- | -------- | ----------------------------------------- |
| `--dry-run` | none  | no       | Show the plan without changing anything.  |
| `--json`    | none  | no       | Print the result as JSON instead of text. |

**What it does:** Keeps a backup in .autoforge.backup-<id>/ and moves the state to .priozar/.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
