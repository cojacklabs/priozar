# priozar audit

Check the project against its adopted profile

Checks each rule of the project's adopted profile and reports PASS, FAIL or not verified, with the reason. A dependency check shows that a package is declared, not that it works.

## Usage

```text
priozar audit [--json]
```

## Switches

| Switch   | Value | Required | Description                               |
| -------- | ----- | -------- | ----------------------------------------- |
| `--json` | none  | no       | Print the result as JSON instead of text. |

## Examples

```text
priozar audit
```

## What it does to the project

Reads the profile and the project's manifests. Changes nothing.

## Notes

- Fails with a not-found status when the project has no profile. Run profile apply first.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
