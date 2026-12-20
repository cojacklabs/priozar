# priozar gate

Run retained quality and security checks

Runs the quality gate on the files that changed: a secret scan, structured-file syntax, comment governance (every TODO or FIXME needs a task or issue reference), binary files and any commands the project configured. Each result is kept as validation evidence.

## Usage

```text
priozar gate check [--path <file>] [--files <file,file>] [--json]
```

## Subcommands

| Subcommand                     | What it does         |
| ------------------------------ | -------------------- |
| [`check`](#priozar-gate-check) | Run the quality gate |

## What it does to the project

Records validation evidence. It never changes your files.

## Notes

- With active work, it inspects the tracked and untracked Git changes that match the work's scope.
- A found secret is reported with its file and line, never its value.
- Exit status 0 when every check passes or warns, an invalid-state status when one fails.

## priozar gate check

Run the quality gate

```text
priozar gate check [--path <file>] [--files <file,file>] [--json]
```

| Switch    | Value         | Required | Description                                                                                 |
| --------- | ------------- | -------- | ------------------------------------------------------------------------------------------- |
| `--path`  | `<file>`      | no       | Check this file even if it did not change. Can be repeated.                                 |
| `--files` | `<file,file>` | no       | Check these files, given as a comma-separated list. Use it in a project that is not in Git. |
| `--json`  | none          | no       | Print the result as JSON instead of text.                                                   |

```text
priozar gate check
priozar gate check --path src/memory/store.ts --json
```

**What it does:** Reads the files and records the results as validation evidence under .priozar/.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
