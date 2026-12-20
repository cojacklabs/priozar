# priozar decide

Record or supersede an architectural decision

Records a decision with its reasoning, so later sessions can find out why something was done. Every work item needs a decision linked with --work before it can be completed. Values that start with -- are read as switches, so word a value so it does not start with two dashes.

## Usage

```text
priozar decide --statement <text> --reasoning <text> --consequence <text> --scope <tag> --keyword <tag> [--work <work-id>] [--kind <kind>] [--supersedes <decision-id>] [--evidence <evidence-id>]
```

## Switches

| Switch          | Value                                           | Required | Description                                                                                         |
| --------------- | ----------------------------------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `--statement`   | `<text>`                                        | yes      | What was decided, in one or two sentences.                                                          |
| `--reasoning`   | `<text>`                                        | yes      | Why this was decided and what was weighed.                                                          |
| `--consequence` | `<text>`                                        | yes      | What follows from the decision. Give at least one. Can be repeated.                                 |
| `--scope`       | `<tag>`                                         | yes      | The area the decision covers, such as cli or memory. Can be repeated.                               |
| `--keyword`     | `<tag>`                                         | yes      | A word that helps priozar why find the decision. Can be repeated.                                   |
| `--work`        | `<work-id>`                                     | no       | Link the decision to a work item. Required before done for that item. Can be repeated.              |
| `--kind`        | architecture, bugfix, feature-note, skip-reason | no       | bugfix and feature-note decisions feed the changelog. skip-reason is created by done --no-decision. |
| `--supersedes`  | `<decision-id>`                                 | no       | Mark an earlier decision as replaced by this one.                                                   |
| `--evidence`    | `<evidence-id>`                                 | no       | Attach recorded evidence that supports the decision. Can be repeated.                               |

## Examples

```text
priozar decide --statement "Store memory as one file per item" --reasoning "A merge conflict touches one item, not the whole store" --consequence "Each file carries its own schemaVersion" --scope memory --keyword schema --work issue.memory-item-schema
```

## What it does to the project

Writes the decision to .priozar/state/decisions.json.

## Notes

- Exit status 2 means a required switch is missing, a value is missing, or a single-use switch was repeated.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
