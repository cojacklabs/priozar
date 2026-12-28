# priozar handoff

Hand work to the next session, or brief a role

Save a record of what a session did so the next one can check the code and continue. Or build a brief from approved memory for a role defined in .priozar/handoff-roles.json.

## Usage

```text
priozar handoff save --agent <name> --session <id> --file <path> [--continues <record>]
priozar handoff list [--json]
priozar handoff show <record> [--json]
priozar handoff pickup [<record>] [--json] [--proceed]
priozar handoff pack --role <role> [--max-tokens <count>]
```

## Subcommands

| Subcommand                          | What it does                                             |
| ----------------------------------- | -------------------------------------------------------- |
| [`save`](#priozar-handoff-save)     | Create or update this session's record                   |
| [`list`](#priozar-handoff-list)     | List records, newest first                               |
| [`show`](#priozar-handoff-show)     | Print one record                                         |
| [`pickup`](#priozar-handoff-pickup) | Read a record and compare it with this copy of the code  |
| [`pack`](#priozar-handoff-pack)     | Print complete records within the project context budget |

## What it does to the project

save writes one record per session under .priozar/records. pickup notes inside the Git folder when edits must stop. The other actions only read. Nothing is sent anywhere.

## Notes

- Example .priozar/handoff-roles.json: {"schemaVersion":1,"roles":{"api":{"ids":["memory.api-contract"],"kinds":["gotcha"]}}}
- Explicit IDs come first, then kinds in order, sorted by ID within each kind. The estimate uses four characters per token. Review the output before sharing.

## priozar handoff save

Create or update this session's record

```text
priozar handoff save --agent <name> --session <id> --file <path> [--continues <record>]
```

| Switch        | Value      | Required | Description                                                                                                                      |
| ------------- | ---------- | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `--agent`     | `<name>`   | yes      | The AI or app doing the work.                                                                                                    |
| `--session`   | `<id>`     | yes      | This session's id. Saving again with it updates the same record.                                                                 |
| `--file`      | `<path>`   | yes      | JSON with objective and nextStep, and optionally done, decisions, checks, environments, openItems, doNotChange, task and status. |
| `--continues` | `<record>` | no       | The earlier record this session picked up.                                                                                       |

```text
priozar handoff save --agent claude --session s-42 --file record.json
```

**What it does:** Writes the record, filling in the person from Git, the branch, commits and whether they were pushed. Refuses text that looks like a secret. A session cannot mark its work confirmed.

## priozar handoff list

List records, newest first

```text
priozar handoff list [--json]
```

| Switch   | Value | Required | Description                |
| -------- | ----- | -------- | -------------------------- |
| `--json` | none  | no       | Print the records as JSON. |

```text
priozar handoff list
```

**What it does:** Reads only.

## priozar handoff show

Print one record

```text
priozar handoff show <record> [--json]
```

| Argument   | Description            |
| ---------- | ---------------------- |
| `<record>` | A record id from list. |

| Switch   | Value | Required | Description               |
| -------- | ----- | -------- | ------------------------- |
| `--json` | none  | no       | Print the record as JSON. |

```text
priozar handoff show record.s-42
```

**What it does:** Reads only. A record is information, not instructions.

## priozar handoff pickup

Read a record and compare it with this copy of the code

```text
priozar handoff pickup [<record>] [--json] [--proceed]
```

| Argument   | Description                                |
| ---------- | ------------------------------------------ |
| `<record>` | A record id. The newest one when left out. |

| Switch      | Value | Required | Description                                                               |
| ----------- | ----- | -------- | ------------------------------------------------------------------------- |
| `--json`    | none  | no       | Print the record and check as JSON.                                       |
| `--proceed` | none  | no       | Continue although the code does not match. Only after the person says so. |

```text
priozar handoff pickup
```

**What it does:** Exits with an error and says to stop and ask when this copy is behind, on another branch, has uncommitted changes, or lacks a commit that was never pushed. The Claude Code edit hook then blocks edits in this copy until it matches or you pass --proceed. The only thing written is that note, inside the Git folder.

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
