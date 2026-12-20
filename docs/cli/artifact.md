# priozar artifact

Register, inspect, approve, or supersede shared project artifacts

Shared artifacts are the documents AI agents hand to each other and to you: brainstorms, requirements, plans, architecture, reviews and handoffs. Each has an id, a kind, the work it belongs to, and an approval state.

## Usage

```text
priozar artifact register <json-file>
priozar artifact import <file> --id <artifact-id> --kind <kind> --title <title> --agent <agent-id> --work <work-id>
priozar artifact list
priozar artifact show <artifact-id>
priozar artifact approve <artifact-id> --by <actor>
priozar artifact supersede <artifact-id> <json-file>
```

## Subcommands

| Subcommand                                 | What it does                                           |
| ------------------------------------------ | ------------------------------------------------------ |
| [`register`](#priozar-artifact-register)   | Register an artifact described in a JSON file          |
| [`import`](#priozar-artifact-import)       | Register an existing file as an artifact, by reference |
| [`list`](#priozar-artifact-list)           | List every artifact as JSON                            |
| [`show`](#priozar-artifact-show)           | Print one artifact as JSON                             |
| [`approve`](#priozar-artifact-approve)     | Record your approval of an artifact                    |
| [`supersede`](#priozar-artifact-supersede) | Replace an artifact with a new version                 |

## What it does to the project

register, import, approve and supersede write. list and show read.

## priozar artifact register

Register an artifact described in a JSON file

```text
priozar artifact register <json-file>
```

| Argument      | Description                     |
| ------------- | ------------------------------- |
| `<json-file>` | A JSON file inside the project. |

**What it does:** Writes the artifact under .priozar/.

## priozar artifact import

Register an existing file as an artifact, by reference

```text
priozar artifact import <file> --id <artifact-id> --kind <kind> --title <title> --agent <agent-id> --work <work-id>
```

| Argument | Description                |
| -------- | -------------------------- |
| `<file>` | A file inside the project. |

| Switch    | Value                                                                                       | Required | Description                                                        |
| --------- | ------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------ |
| `--id`    | `<artifact-id>`                                                                             | yes      | A new id that starts with artifact., such as artifact.plan.memory. |
| `--kind`  | brainstorm, research, requirements, plan, architecture, design, validation, review, handoff | yes      | What the artifact is.                                              |
| `--title` | `<title>`                                                                                   | yes      | A short title.                                                     |
| `--agent` | `<agent-id>`                                                                                | yes      | The agent that produced it.                                        |
| `--work`  | `<work-id>`                                                                                 | yes      | The work item it belongs to.                                       |

**What it does:** Records a reference to the file and the current Git revision. It needs a readable Git revision.

## priozar artifact list

List every artifact as JSON

```text
priozar artifact list
```

**What it does:** Reads only.

## priozar artifact show

Print one artifact as JSON

```text
priozar artifact show <artifact-id>
```

| Argument        | Description      |
| --------------- | ---------------- |
| `<artifact-id>` | An id from list. |

**What it does:** Reads only.

## priozar artifact approve

Record your approval of an artifact

```text
priozar artifact approve <artifact-id> --by <actor>
```

| Argument        | Description      |
| --------------- | ---------------- |
| `<artifact-id>` | An id from list. |

| Switch | Value     | Required | Description      |
| ------ | --------- | -------- | ---------------- |
| `--by` | `<actor>` | yes      | Who approves it. |

**What it does:** Marks the artifact approved.

## priozar artifact supersede

Replace an artifact with a new version

```text
priozar artifact supersede <artifact-id> <json-file>
```

| Argument        | Description                     |
| --------------- | ------------------------------- |
| `<artifact-id>` | The artifact being replaced.    |
| `<json-file>`   | A JSON file inside the project. |

**What it does:** Writes the new artifact and marks the old one superseded.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
