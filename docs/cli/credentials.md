# priozar credentials

Manage local Agent provider credentials

Stores, checks and removes the API key the separate Priozar Agent uses. Core never reads the key itself: it passes the command to the Agent.

## Usage

```text
priozar credentials set openai
priozar credentials status openai
priozar credentials delete openai
```

## Subcommands

| Subcommand                              | What it does                |
| --------------------------------------- | --------------------------- |
| [`set`](#priozar-credentials-set)       | Store the key               |
| [`status`](#priozar-credentials-status) | Say whether a key is stored |
| [`delete`](#priozar-credentials-delete) | Remove the stored key       |

## What it does to the project

Handled by the Priozar Agent, not by Core.

## Notes

- It needs @cojacklabs/priozar-agent. Without it the command says to install it.

## priozar credentials set

Store the key

```text
priozar credentials set openai
```

**What it does:** Asks the Agent to save the key on this computer.

## priozar credentials status

Say whether a key is stored

```text
priozar credentials status openai
```

**What it does:** Reads only.

## priozar credentials delete

Remove the stored key

```text
priozar credentials delete openai
```

**What it does:** Deletes the key from this computer.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
