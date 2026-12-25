# priozar whoami

Show the signed-in account

Asks the hosted service who this computer is signed in as: email address, account status and organization.

## Usage

```text
priozar whoami [--json]
```

## Switches

| Switch   | Value | Required | Description               |
| -------- | ----- | -------- | ------------------------- |
| `--json` | none  | no       | Print the result as JSON. |

## What it does to the project

Renews the stored sign-in and contacts the service. Changes no project files.

## Notes

- Exit status is not zero when you are not signed in.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
