# priozar handoff

Build a role-specific brief from approved memory

Define roles in .priozar/handoff-roles.json. List memory ids in priority order or select kinds. No roles are built in.

## Usage

```text
priozar handoff pack --role <role> [--max-tokens <count>]
```

## Subcommands

| Subcommand                      | What it does                                             |
| ------------------------------- | -------------------------------------------------------- |
| [`pack`](#priozar-handoff-pack) | Print complete records within the project context budget |

## What it does to the project

Reads project settings and memory. Prints the brief to stdout without saving or sending it.

## Notes

- Example .priozar/handoff-roles.json: {"schemaVersion":1,"roles":{"api":{"ids":["memory.api-contract"],"kinds":["gotcha"]}}}
- Explicit IDs come first, then kinds in order, sorted by ID within each kind. The estimate uses four characters per token. Review the output before sharing.

## priozar handoff pack

Print complete records within the project context budget

```text
priozar handoff pack --role <role> [--max-tokens <count>]
```

| Switch         | Value     | Required | Description                                            |
| -------------- | --------- | -------- | ------------------------------------------------------ |
| `--role`       | `<role>`  | yes      | Exact role key from handoff-roles.json.                |
| `--max-tokens` | `<count>` | no       | Lower the project token estimate limit for this brief. |

```text
priozar handoff pack --role api --max-tokens 1500
```

**What it does:** Reads only. Diagnostics go to stderr.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
