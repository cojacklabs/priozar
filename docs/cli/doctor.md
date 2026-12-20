# priozar doctor

Check Priozar installation health

Checks that Priozar is installed and healthy here: the Node version, the global registry, the project root, the agent contract, file access, the installation state, upgrade review, and memory items. It prints one line per check as PASS, WARN or FAIL.

## Usage

```text
priozar doctor
```

## Examples

```text
priozar doctor
```

## What it does to the project

Reads the installation. On a fresh clone it recreates missing local session files.

## Notes

- It takes no arguments.
- Exit status 0 when nothing fails (warnings are allowed), and an invalid-state status when a check fails.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
