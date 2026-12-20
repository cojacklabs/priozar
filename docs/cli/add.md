# priozar add

Create a feature, phase, task, or issue

Creates a planned work item. A feature holds phases, a phase holds tasks, and an issue is standalone work. Tasks and issues carry a file scope that guardrails enforce once the work is started. Write the id Priozar prints, because start needs it.

## Usage

```text
priozar add feature --name <name> --description <text>
priozar add phase --feature <feature-id> --name <name> --description <text>
priozar add task --phase <phase-id> --name <name> --description <text> --include <pattern> [--include <pattern>] [--exclude <pattern>]
priozar add issue --name <name> --description <text> --include <pattern> [--include <pattern>] [--exclude <pattern>]
```

## Subcommands

| Subcommand                        | What it does                                  |
| --------------------------------- | --------------------------------------------- |
| [`feature`](#priozar-add-feature) | A large goal made of phases                   |
| [`phase`](#priozar-add-phase)     | A stage of a feature, made of tasks           |
| [`task`](#priozar-add-task)       | A unit of work inside a phase                 |
| [`issue`](#priozar-add-issue)     | Standalone work that is not part of a feature |

## What it does to the project

Writes the new item to .priozar/state/work.json. It does not start the work.

## Notes

- A switch that does not apply to the kind is an error: --include and --exclude do not apply to a feature or phase.
- Values that start with -- are read as switches.

## priozar add feature

A large goal made of phases

```text
priozar add feature --name <name> --description <text>
```

| Switch          | Value    | Required | Description                         |
| --------------- | -------- | -------- | ----------------------------------- |
| `--name`        | `<name>` | yes      | A short title for the work.         |
| `--description` | `<text>` | yes      | What the work is and why it exists. |

**What it does:** Writes a planned feature to .priozar/state/work.json.

## priozar add phase

A stage of a feature, made of tasks

```text
priozar add phase --feature <feature-id> --name <name> --description <text>
```

| Switch          | Value          | Required | Description                         |
| --------------- | -------------- | -------- | ----------------------------------- |
| `--feature`     | `<feature-id>` | yes      | The feature this phase belongs to.  |
| `--name`        | `<name>`       | yes      | A short title for the work.         |
| `--description` | `<text>`       | yes      | What the work is and why it exists. |

**What it does:** Writes a planned phase to .priozar/state/work.json.

## priozar add task

A unit of work inside a phase

```text
priozar add task --phase <phase-id> --name <name> --description <text> --include <pattern> [--exclude <pattern>]
```

| Switch          | Value        | Required | Description                                                                                                        |
| --------------- | ------------ | -------- | ------------------------------------------------------------------------------------------------------------------ |
| `--phase`       | `<phase-id>` | yes      | The phase this task belongs to.                                                                                    |
| `--name`        | `<name>`     | yes      | A short title for the work.                                                                                        |
| `--description` | `<text>`     | yes      | What the work is and why it exists.                                                                                |
| `--include`     | `<pattern>`  | yes      | A file pattern the work may change, such as src/memory/**. Give at least one for a task or issue. Can be repeated. |
| `--exclude`     | `<pattern>`  | no       | A file pattern the work must not change. Can be repeated.                                                          |

**What it does:** Writes a planned task to .priozar/state/work.json.

## priozar add issue

Standalone work that is not part of a feature

```text
priozar add issue --name <name> --description <text> --include <pattern> [--exclude <pattern>]
```

| Switch          | Value       | Required | Description                                                                                                        |
| --------------- | ----------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| `--name`        | `<name>`    | yes      | A short title for the work.                                                                                        |
| `--description` | `<text>`    | yes      | What the work is and why it exists.                                                                                |
| `--include`     | `<pattern>` | yes      | A file pattern the work may change, such as src/memory/**. Give at least one for a task or issue. Can be repeated. |
| `--exclude`     | `<pattern>` | no       | A file pattern the work must not change. Can be repeated.                                                          |

```text
priozar add issue --name "Fix the footer link" --description "The footer links to the wrong page." --include apps/website/**
```

**What it does:** Writes a planned issue to .priozar/state/work.json.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
