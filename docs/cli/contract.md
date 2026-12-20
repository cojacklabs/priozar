# priozar contract

Generate and validate the agent execution contract

The agent contract states how an AI agent must work in this project: its project root, the validation commands to run, and the guardrails. generate writes it for one agent.

## Usage

```text
priozar contract generate <agent-id>
priozar contract show
priozar contract validate
```

## Subcommands

| Subcommand                               | What it does                     |
| ---------------------------------------- | -------------------------------- |
| [`generate`](#priozar-contract-generate) | Write the contract for one agent |
| [`show`](#priozar-contract-show)         | Print the contract as JSON       |
| [`validate`](#priozar-contract-validate) | Check that the contract is valid |

## What it does to the project

generate writes. show and validate read.

## priozar contract generate

Write the contract for one agent

```text
priozar contract generate <agent-id>
```

| Argument     | Description                                  |
| ------------ | -------------------------------------------- |
| `<agent-id>` | A supported agent, from priozar agents list. |

**What it does:** Writes agent-contract.json in the state folder.

## priozar contract show

Print the contract as JSON

```text
priozar contract show
```

**What it does:** Reads only.

## priozar contract validate

Check that the contract is valid

```text
priozar contract validate
```

**What it does:** Reads only.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
