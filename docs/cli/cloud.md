# priozar cloud

Use hosted project memory (preview)

Links this project to the signed-in account, then lists, reads and proposes hosted memory. A proposal is never used until a person approves it in a browser. This is separate from priozar memory, which stays in the project.

## Usage

```text
priozar cloud <link|list|show|propose|review>
```

## Subcommands

| Subcommand                          | What it does                                    |
| ----------------------------------- | ----------------------------------------------- |
| [`link`](#priozar-cloud-link)       | Link this folder to a hosted project            |
| [`list`](#priozar-cloud-list)       | List hosted memory                              |
| [`show`](#priozar-cloud-show)       | Print the approved version of one memory        |
| [`propose`](#priozar-cloud-propose) | Propose new content for one memory              |
| [`review`](#priozar-cloud-review)   | Get the page where a person approves or rejects |

## What it does to the project

Contacts the hosted service and renews the stored sign-in. Only link writes a project file.

## Notes

- Sign in first with priozar login.
- The sign-in is kept in the operating-system credential store. Priozar never writes tokens to a file.

## priozar cloud link

Link this folder to a hosted project

```text
priozar cloud link [<name>]
```

| Argument | Description                                                |
| -------- | ---------------------------------------------------------- |
| `<name>` | Optional. The hosted project. Defaults to the folder name. |

**What it does:** Creates the hosted project if needed and writes .priozar/cloud.json, which holds the name only.

## priozar cloud list

List hosted memory

```text
priozar cloud list [--json]
```

| Switch   | Value | Required | Description               |
| -------- | ----- | -------- | ------------------------- |
| `--json` | none  | no       | Print the result as JSON. |

**What it does:** Reads only.

## priozar cloud show

Print the approved version of one memory

```text
priozar cloud show <memory-id> [--json]
```

| Argument      | Description               |
| ------------- | ------------------------- |
| `<memory-id>` | For example memory.rules. |

| Switch   | Value | Required | Description               |
| -------- | ----- | -------- | ------------------------- |
| `--json` | none  | no       | Print the result as JSON. |

**What it does:** Reads only. The service records that it was read.

## priozar cloud propose

Propose new content for one memory

```text
priozar cloud propose <memory-id> (--content <text> | --file <path>) [--replace-pending]
```

| Argument      | Description               |
| ------------- | ------------------------- |
| `<memory-id>` | For example memory.rules. |

| Switch              | Value    | Required | Description                                        |
| ------------------- | -------- | -------- | -------------------------------------------------- |
| `--content`         | `<text>` | no       | The content.                                       |
| `--file`            | `<path>` | no       | Read the content from a file.                      |
| `--replace-pending` | none     | no       | Replace a change that is still waiting for review. |
| `--agent`           | `<id>`   | no       | Name the proposing agent. Needs --session.         |
| `--session`         | `<id>`   | no       | The agent's session. Needs --agent.                |

```text
priozar cloud propose memory.rules --file rules.md
```

**What it does:** Sends the content to the service, which stores it encrypted as waiting for review.

## priozar cloud review

Get the page where a person approves or rejects

```text
priozar cloud review <memory-id>
```

| Argument      | Description               |
| ------------- | ------------------------- |
| `<memory-id>` | For example memory.rules. |

**What it does:** Prints a link. At a terminal, press Enter to open it. This command approves nothing: you sign in again in the browser and decide there.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
