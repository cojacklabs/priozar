# priozar memory

Capture, review and inspect project memory

Reads the project's memory items: durable learnings, conventions, how-tos and gotchas kept as files in .priozar/memory/, such as memory.use-short-steps.json. A file this Priozar cannot read is listed as skipped, with the reason.

## Usage

```text
priozar memory add --kind <kind> --title <text> <body-source>
priozar memory propose --kind <kind> --title <text> <body-source> --agent <name> --session <id>
priozar memory import <file> [--message <selector>] [--apply]
priozar memory approve <id>
priozar memory reject <id> --reason <text>
priozar memory list [--status <status>] [--json]
priozar memory show <id>
```

## Subcommands

| Subcommand                           | What it does                                         |
| ------------------------------------ | ---------------------------------------------------- |
| [`import`](#priozar-memory-import)   | Preview older memory or submit it for human review   |
| [`add`](#priozar-memory-add)         | Record a human-approved item                         |
| [`propose`](#priozar-memory-propose) | Submit untrusted AI memory for human review          |
| [`approve`](#priozar-memory-approve) | Accept a pending proposal                            |
| [`reject`](#priozar-memory-reject)   | Decline a pending proposal                           |
| [`list`](#priozar-memory-list)       | One line per item: id, status, kind, scope and title |
| [`show`](#priozar-memory-show)       | Print one item as JSON                               |

## Examples

```text
priozar memory import notes.md
priozar memory import chat.json --message 2 --apply
```

## What it does to the project

Writes local item files after scanning. List and show are read-only. Commit and push items to share across clones.

## Notes

- For add and propose, choose exactly one of --body, --body-file or --stdin. Piped input is for propose only.
- Add, approve and reject require terminal input and output. This prevents accidental approvals but cannot stop deliberate pseudo-terminal automation.
- The mandatory pattern scan can miss secrets. Check content before sharing. There is no override.
- Exit status 0 on success, 2 for a usage error, not-found for an unknown id.

## priozar memory import

Preview older memory or submit it for human review

```text
priozar memory import <file> [--message <selector>] [--apply]
```

| Argument | Description                                                                            |
| -------- | -------------------------------------------------------------------------------------- |
| `<file>` | One UTF-8 Markdown or text note, JSON records or a conversation JSON file up to 2 MiB. |

| Switch      | Value        | Required | Description                                                                |
| ----------- | ------------ | -------- | -------------------------------------------------------------------------- |
| `--message` | `<selector>` | no       | Select one assistant reply by one-based message number or mapping node ID. |
| `--apply`   | none         | no       | Write new items as proposals after validation and scanning.                |

**What it does:** Previews JSON by default. Applying skips repeat imports and never carries over approvals.

## priozar memory add

Record a human-approved item

```text
priozar memory add --kind <kind> --title <text> <body-source> [options]
```

| Switch         | Value                                                  | Required | Description                                                                    |
| -------------- | ------------------------------------------------------ | -------- | ------------------------------------------------------------------------------ |
| `--kind`       | learning, convention, how-to, gotcha, decision-summary | yes      | Type of memory.                                                                |
| `--title`      | `<text>`                                               | yes      | Short title used to generate a unique id.                                      |
| `--body`       | `<text>`                                               | no       | Inline body. Choose exactly one body source.                                   |
| `--body-file`  | `<path>`                                               | no       | Read a UTF-8 body from a file.                                                 |
| `--stdin`      | none                                                   | no       | Read the body from stdin. In a terminal end with a line containing only a dot. |
| `--ref`        | `<type:value>`                                         | no       | Reference a path, symbol or decision, e.g. path:README.md. Can be repeated.    |
| `--scope`      | project, organization                                  | no       | Defaults to project.                                                           |
| `--author`     | `<name>`                                               | no       | Override git config user.name for this human action.                           |
| `--supersedes` | `<id>`                                                 | no       | Mark a previous approved item superseded.                                      |

**What it does:** Shows the item and requires typed confirmation before writing approved memory.

## priozar memory propose

Submit untrusted AI memory for human review

```text
priozar memory propose --kind <kind> --title <text> <body-source> --agent <name> --session <id> [options]
```

| Switch        | Value                                                  | Required | Description                                                                    |
| ------------- | ------------------------------------------------------ | -------- | ------------------------------------------------------------------------------ |
| `--kind`      | learning, convention, how-to, gotcha, decision-summary | yes      | Type of memory.                                                                |
| `--title`     | `<text>`                                               | yes      | Short title used to generate a unique id.                                      |
| `--body`      | `<text>`                                               | no       | Inline body. Choose exactly one body source.                                   |
| `--body-file` | `<path>`                                               | no       | Read a UTF-8 body from a file.                                                 |
| `--stdin`     | none                                                   | no       | Read the body from stdin. In a terminal end with a line containing only a dot. |
| `--ref`       | `<type:value>`                                         | no       | Reference a path, symbol or decision, e.g. path:README.md. Can be repeated.    |
| `--scope`     | project, organization                                  | no       | Defaults to project.                                                           |
| `--agent`     | `<name>`                                               | yes      | Proposing agent.                                                               |
| `--session`   | `<id>`                                                 | yes      | Opaque session identifier. Never include a transcript.                         |

**What it does:** Creates a proposed item only.

## priozar memory approve

Accept a pending proposal

```text
priozar memory approve <id> [--author <name>]
```

| Switch     | Value    | Required | Description                                          |
| ---------- | -------- | -------- | ---------------------------------------------------- |
| `--author` | `<name>` | no       | Override git config user.name for this human action. |

**What it does:** Requires typed confirmation and records the reviewer while preserving the proposer.

## priozar memory reject

Decline a pending proposal

```text
priozar memory reject <id> --reason <text> [--author <name>]
```

| Switch     | Value    | Required | Description                                          |
| ---------- | -------- | -------- | ---------------------------------------------------- |
| `--author` | `<name>` | no       | Override git config user.name for this human action. |
| `--reason` | `<text>` | yes      | Why the proposal was rejected.                       |

**What it does:** Requires typed confirmation and records rejection, reviewer and reason.

## priozar memory list

One line per item: id, status, kind, scope and title

```text
priozar memory list [--status <status>] [--json]
```

| Switch     | Value                                    | Required | Description                       |
| ---------- | ---------------------------------------- | -------- | --------------------------------- |
| `--status` | proposed, approved, rejected, superseded | no       | Filter items by review status.    |
| `--json`   | none                                     | no       | Print { items, skipped } as JSON. |

**What it does:** Reads only.

## priozar memory show

Print one item as JSON

```text
priozar memory show <id>
```

| Argument | Description                                  |
| -------- | -------------------------------------------- |
| `<id>`   | The item id, such as memory.use-short-steps. |

**What it does:** Reads only. Fails with a not-found status for an unknown id.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
