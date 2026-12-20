# priozar profile

Set your standards and adopt them in a project

A profile states your branch rules, stack choices and ask-first items once, in your home folder. A project adopts a copy of it, commits that copy, and is checked against it with audit. Changes to a profile are proposed in a file and approved by you in a terminal.

## Usage

```text
priozar profile init
priozar profile show
priozar profile propose <file>
priozar profile approve
priozar profile apply [--mode <strict|legacy>] [--mobile|--no-mobile] [--payments|--no-payments]
priozar profile except <rule-id> --reason <text>
priozar profile except approve <rule-id>
priozar profile mode <strict|legacy>
```

## Subcommands

| Subcommand                            | What it does                               |
| ------------------------------------- | ------------------------------------------ |
| [`init`](#priozar-profile-init)       | Create an empty profile                    |
| [`show`](#priozar-profile-show)       | Print your profile as JSON                 |
| [`propose`](#priozar-profile-propose) | Suggest rules from a JSON file             |
| [`approve`](#priozar-profile-approve) | Approve the proposed change, in a terminal |
| [`apply`](#priozar-profile-apply)     | Adopt your profile in the current project  |
| [`except`](#priozar-profile-except)   | Skip one rule, with a reason               |
| [`mode`](#priozar-profile-mode)       | Change the project's mode                  |

## What it does to the project

init, propose, approve and show use your profile in your home folder. apply, except and mode change the project's copy.

## Notes

- The confirmation is a guardrail, not a lock: an agent with shell access can edit the files, and Git shows the change to the project copy.

## priozar profile init

Create an empty profile

```text
priozar profile init
```

**What it does:** Creates version 1 of your profile in your home folder.

## priozar profile show

Print your profile as JSON

```text
priozar profile show
```

**What it does:** Reads only. Fails if you have no profile.

## priozar profile propose

Suggest rules from a JSON file

```text
priozar profile propose <file>
```

| Argument | Description                                                             |
| -------- | ----------------------------------------------------------------------- |
| `<file>` | A JSON file with rules and askFirst, as described in the CLI reference. |

**What it does:** Saves the proposal. Nothing applies until you approve it.

## priozar profile approve

Approve the proposed change, in a terminal

```text
priozar profile approve
```

**What it does:** Prints the proposal and asks you to confirm. On yes, writes a new profile version.

## priozar profile apply

Adopt your profile in the current project

```text
priozar profile apply [--mode <strict|legacy>] [--mobile|--no-mobile] [--payments|--no-payments]
```

| Switch          | Value          | Required | Description                                                                                                           |
| --------------- | -------------- | -------- | --------------------------------------------------------------------------------------------------------------------- |
| `--mode`        | strict, legacy | no       | legacy only warns. strict fails the gate and stops done while a must rule is broken. Without it, a terminal asks you. |
| `--mobile`      | none           | no       | The project is a mobile app, so mobile rules apply.                                                                   |
| `--no-mobile`   | none           | no       | The project is not a mobile app.                                                                                      |
| `--payments`    | none           | no       | The project takes payments, so payment rules apply.                                                                   |
| `--no-payments` | none           | no       | The project takes no payments.                                                                                        |

```text
priozar profile apply --mode strict --payments
```

**What it does:** Writes the project's copy of the profile. Reapplying an older profile, or one that drops or changes a rule, needs your confirmation in a terminal.

## priozar profile except

Skip one rule, with a reason

```text
priozar profile except <rule-id> --reason <text>  |  priozar profile except approve <rule-id>
```

| Argument    | Description                           |
| ----------- | ------------------------------------- |
| `<rule-id>` | The rule to skip, such as stack.auth. |

| Switch     | Value    | Required | Description                         |
| ---------- | -------- | -------- | ----------------------------------- |
| `--reason` | `<text>` | yes      | Why the rule should not apply here. |

**What it does:** Proposes the exception. You approve it yourself, in a terminal, with except approve <rule-id>.

## priozar profile mode

Change the project's mode

```text
priozar profile mode <strict|legacy>
```

| Argument | Description |
| -------- | ----------- |
| `<strict | legacy>`    | The new mode. |

**What it does:** Updates the project's profile. Needs a profile applied first.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
