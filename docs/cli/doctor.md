# priozar doctor

Check Priozar installation health

Checks that Priozar is installed and healthy here: the Node version, the global registry, the project root, the agent contract, file access, the installation state, upgrade review, and memory items. It prints one line per check as PASS, WARN or FAIL.

## Usage

```text
priozar doctor
priozar doctor --mcp [--installations]
priozar doctor --installations
```

## Switches

| Switch            | Value | Required | Description                                                                           |
| ----------------- | ----- | -------- | ------------------------------------------------------------------------------------- |
| `--mcp`           | none  | no       | Verify the local CLI and MCP builds and compare advertised and discovered tool names. |
| `--installations` | none  | no       | List distinct Priozar launchers on PATH without running them.                         |

## Examples

```text
priozar doctor --installations --mcp
```

## What it does to the project

Reads the installation. On a fresh clone it recreates missing local session files.

## Notes

- Either flag runs only the selected read-only diagnostics. No project or internet connection is required.
- Exit status 0 when nothing fails (warnings are allowed), and an invalid-state status when a check fails.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
