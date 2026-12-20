# priozar bootstrap

Inspect project readiness for structured initialization

Walks a new project from an idea to an approved vision: record discovery answers, generate a vision document, check new ideas against its non-goals, and approve the artifacts that make up the project's foundation.

## Usage

```text
priozar bootstrap inspect
priozar bootstrap scaffold
priozar bootstrap status
priozar bootstrap gates
priozar bootstrap discovery-questions <json-file>
priozar bootstrap discover <json-file>
priozar bootstrap vision
priozar bootstrap vision-amend <json-file>
priozar bootstrap vision-check <idea>
priozar bootstrap vision-approve <idea>
priozar bootstrap approve <artifact-id> [--evidence <path|workflow-id>]
```

## Subcommands

| Subcommand                                                      | What it does                                            |
| --------------------------------------------------------------- | ------------------------------------------------------- |
| [`inspect`](#priozar-bootstrap-inspect)                         | Report project readiness as JSON                        |
| [`scaffold`](#priozar-bootstrap-scaffold)                       | Create the bootstrap manifest                           |
| [`status`](#priozar-bootstrap-status)                           | Print the manifest, or say it is not scaffolded         |
| [`gates`](#priozar-bootstrap-gates)                             | Evaluate the bootstrap gates                            |
| [`discovery-questions`](#priozar-bootstrap-discovery-questions) | List the discovery questions an answer file leaves open |
| [`discover`](#priozar-bootstrap-discover)                       | Record discovery answers                                |
| [`vision`](#priozar-bootstrap-vision)                           | Generate VISION.md from approved discovery              |
| [`vision-amend`](#priozar-bootstrap-vision-amend)               | Append an approved amendment to VISION.md               |
| [`vision-check`](#priozar-bootstrap-vision-check)               | Check an idea against the vision's non-goals            |
| [`vision-approve`](#priozar-bootstrap-vision-approve)           | Record your approval of an idea                         |
| [`approve`](#priozar-bootstrap-approve)                         | Approve a bootstrap artifact                            |

## What it does to the project

scaffold, discover, vision, vision-amend, vision-approve and approve write. The others read.

## priozar bootstrap inspect

Report project readiness as JSON

```text
priozar bootstrap inspect
```

**What it does:** Reads only.

## priozar bootstrap scaffold

Create the bootstrap manifest

```text
priozar bootstrap scaffold
```

**What it does:** Writes .priozar/bootstrap/manifest.json.

## priozar bootstrap status

Print the manifest, or say it is not scaffolded

```text
priozar bootstrap status
```

**What it does:** Reads only. Before scaffold it exits successfully with status not-scaffolded and the next command.

## priozar bootstrap gates

Evaluate the bootstrap gates

```text
priozar bootstrap gates
```

**What it does:** Reads only.

## priozar bootstrap discovery-questions

List the discovery questions an answer file leaves open

```text
priozar bootstrap discovery-questions <json-file>
```

| Argument      | Description                     |
| ------------- | ------------------------------- |
| `<json-file>` | A JSON file inside the project. |

| Switch     | Value | Required | Description                                                                    |
| ---------- | ----- | -------- | ------------------------------------------------------------------------------ |
| `--schema` | none  | no       | Print the JSON Schema for the input file instead of running. It takes no file. |

**What it does:** Reads only.

## priozar bootstrap discover

Record discovery answers

```text
priozar bootstrap discover <json-file>
```

| Argument      | Description                     |
| ------------- | ------------------------------- |
| `<json-file>` | A JSON file inside the project. |

| Switch     | Value | Required | Description                                                                    |
| ---------- | ----- | -------- | ------------------------------------------------------------------------------ |
| `--schema` | none  | no       | Print the JSON Schema for the input file instead of running. It takes no file. |

**What it does:** Writes .priozar/bootstrap/discovery.json.

## priozar bootstrap vision

Generate VISION.md from approved discovery

```text
priozar bootstrap vision
```

**What it does:** Writes VISION.md. It needs discovery that was recorded as approved.

## priozar bootstrap vision-amend

Append an approved amendment to VISION.md

```text
priozar bootstrap vision-amend <json-file>
```

| Argument      | Description                                  |
| ------------- | -------------------------------------------- |
| `<json-file>` | An approved discovery file with the changes. |

**What it does:** Appends to VISION.md. It needs an existing VISION.md.

## priozar bootstrap vision-check

Check an idea against the vision's non-goals

```text
priozar bootstrap vision-check <idea>
```

| Argument | Description                         |
| -------- | ----------------------------------- |
| `<idea>` | The idea, in a few words. Quote it. |

**What it does:** Reads VISION.md and prints the result as JSON.

## priozar bootstrap vision-approve

Record your approval of an idea

```text
priozar bootstrap vision-approve <idea>
```

| Argument | Description                         |
| -------- | ----------------------------------- |
| `<idea>` | The idea, in a few words. Quote it. |

**What it does:** Writes .priozar/bootstrap/vision-approvals.json.

## priozar bootstrap approve

Approve a bootstrap artifact

```text
priozar bootstrap approve <artifact-id> [--evidence <path|workflow-id>]
```

| Argument        | Description                  |
| --------------- | ---------------------------- |
| `<artifact-id>` | An artifact in the manifest. |

| Switch       | Value                 | Required | Description                                                                                        |
| ------------ | --------------------- | -------- | -------------------------------------------------------------------------------------------------- |
| `--evidence` | `<path\|workflow-id>` | no       | What shows it is done: a file path, or a completed workflow id. An active workflow run is refused. |

**What it does:** Updates the manifest with the approval time and evidence.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
