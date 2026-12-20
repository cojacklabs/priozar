# priozar upgrade

List what an existing project does to take the installed release

Lists the actions each Priozar release since the version this project last reviewed asks you to take, required ones first. It never runs them. An agent applies the required ones after you approve.

## Usage

```text
priozar upgrade [--from <version>] [--json]
priozar upgrade --acknowledge
```

## Switches

| Switch          | Value       | Required | Description                                                                                       |
| --------------- | ----------- | -------- | ------------------------------------------------------------------------------------------------- |
| `--from`        | `<version>` | no       | List every release after this version, instead of since the last review.                          |
| `--json`        | none        | no       | Print the result as JSON instead of text.                                                         |
| `--acknowledge` | none        | no       | Record that the installed version has been reviewed. It cannot be combined with --from or --json. |

## Examples

```text
priozar upgrade
priozar upgrade --from 0.2.0
priozar upgrade --acknowledge
```

## What it does to the project

Reads the release notes. Only --acknowledge writes: it records the reviewed version in .priozar/upgrade.json.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
