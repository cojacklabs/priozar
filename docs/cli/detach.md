# priozar detach

Remove a project from the global registry

Removes a project from your global registry. The project's own .priozar/ folder and files stay where they are.

## Usage

```text
priozar detach <path>
```

## Arguments

| Argument | Description         |
| -------- | ------------------- |
| `<path>` | The project folder. |

## Examples

```text
priozar detach "$PWD"
```

## What it does to the project

Edits the global registry only.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
