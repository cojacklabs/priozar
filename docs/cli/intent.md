# priozar intent

Assess intent and generate planning artifacts

Turns a written statement of what you want built into an assessment of how ready it is, and the workflow stages the work should go through. With --artifact it also drafts planning documents such as a feature brief or technical plan.

## Usage

```text
priozar intent assess <json-file> --kind <kind> [--artifact <kind>] [--persist]
priozar intent assess --schema
priozar intent register <json-file>
```

## Subcommands

| Subcommand                             | What it does                       |
| -------------------------------------- | ---------------------------------- |
| [`assess`](#priozar-intent-assess)     | Assess an intent file              |
| [`register`](#priozar-intent-register) | Store an intent as a specification |

## What it does to the project

assess reads unless --persist is given. register writes.

## priozar intent assess

Assess an intent file

```text
priozar intent assess <json-file> --kind <kind> [--artifact <kind>] [--persist]
```

| Argument      | Description                     |
| ------------- | ------------------------------- |
| `<json-file>` | A JSON file inside the project. |

| Switch       | Value                                                                          | Required | Description                                                                                     |
| ------------ | ------------------------------------------------------------------------------ | -------- | ----------------------------------------------------------------------------------------------- |
| `--kind`     | implementation, research, architecture, design, planning, data, security       | yes      | The kind of work the intent describes.                                                          |
| `--artifact` | feature-brief, technical-plan, design-brief, user-stories, acceptance-criteria | no       | Also draft this planning document. Can be repeated.                                             |
| `--persist`  | none                                                                           | no       | Save the drafted planning documents. If work is active, also register them as shared artifacts. |
| `--schema`   | none                                                                           | no       | Print the JSON Schema for the input file instead of running. It takes no file.                  |

```text
priozar intent assess intent.json --kind implementation --artifact technical-plan --persist
```

**What it does:** Prints the assessment. With --persist it writes planning documents.

## priozar intent register

Store an intent as a specification

```text
priozar intent register <json-file>
```

| Argument      | Description                     |
| ------------- | ------------------------------- |
| `<json-file>` | A JSON file inside the project. |

**What it does:** Writes the intent specification under .priozar/.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
