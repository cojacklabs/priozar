# priozar context

Generate the active work build packet

Compiles the packet an AI reads before working: the active work, its scope, the decisions and doctrines that apply, and the guardrails. Run it after start.

## Usage

```text
priozar context [--explain]
```

## Switches

| Switch      | Value | Required | Description                                                                                  |
| ----------- | ----- | -------- | -------------------------------------------------------------------------------------------- |
| `--explain` | none  | no       | After the packet, show why each part was included, and the trace links that touch this work. |

## Examples

```text
priozar context
priozar context --explain
```

## What it does to the project

Writes the packet as a file under .priozar/ for the active work, and prints it.

## Notes

- It needs active work. Run start first.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
