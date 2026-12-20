# priozar strategy

Record explainable strategy assessments and their decision label

Scores a work item on eight factors and records a decision label: now, next, later or backlog. Each assessment also records a linked decision, so the reasoning stays searchable. Use it before starting significant work.

## Usage

```text
priozar strategy assess <work-id> --alignment <level> --value <level> --risk <level> --cost <level> --evidence-strength <level> --dependency-pressure <level> --complexity <level> --release-constraint <level> --decision <label> --rationale <text> [--evidence <evidence-id>] [--supersedes <strategy-id>]
priozar strategy list [--decision <label>] [--work <work-id>]
priozar strategy show <id>
priozar strategy history <work-id>
```

## Subcommands

| Subcommand                             | What it does                                         |
| -------------------------------------- | ---------------------------------------------------- |
| [`assess`](#priozar-strategy-assess)   | Record an assessment for a work item                 |
| [`list`](#priozar-strategy-list)       | List assessments                                     |
| [`show`](#priozar-strategy-show)       | Show one assessment                                  |
| [`history`](#priozar-strategy-history) | Show every assessment of one work item, oldest first |

## What it does to the project

assess writes an assessment and a linked decision. list, show and history only read.

## Notes

- Each factor takes low, medium, high or uncertain. Use uncertain when you cannot judge it yet.

## priozar strategy assess

Record an assessment for a work item

```text
priozar strategy assess <work-id> --alignment <level> --value <level> ... --decision <label> --rationale <text>
```

| Argument    | Description                                          |
| ----------- | ---------------------------------------------------- |
| `<work-id>` | The work item being assessed, such as issue.my-work. |

| Switch                  | Value                        | Required | Description                                             |
| ----------------------- | ---------------------------- | -------- | ------------------------------------------------------- |
| `--alignment`           | low, medium, high, uncertain | yes      | How well the work fits the product direction.           |
| `--value`               | low, medium, high, uncertain | yes      | How much it is worth to users.                          |
| `--risk`                | low, medium, high, uncertain | yes      | How likely it is to go wrong or cost more than planned. |
| `--cost`                | low, medium, high, uncertain | yes      | The effort it takes.                                    |
| `--evidence-strength`   | low, medium, high, uncertain | yes      | How well the need is backed by evidence.                |
| `--dependency-pressure` | low, medium, high, uncertain | yes      | How much other planned work depends on it.              |
| `--complexity`          | low, medium, high, uncertain | yes      | How hard it is to build correctly.                      |
| `--release-constraint`  | low, medium, high, uncertain | yes      | How tightly a release date or version forces it.        |
| `--decision`            | now, next, later, backlog    | yes      | The resulting priority label.                           |
| `--rationale`           | `<text>`                     | yes      | Why those scores lead to that label.                    |
| `--evidence`            | `<evidence-id>`              | no       | Attach recorded evidence. Can be repeated.              |
| `--supersedes`          | `<strategy-id>`              | no       | Replace an earlier assessment of the same work.         |

```text
priozar strategy assess issue.my-work --alignment high --value high --risk low --cost medium --evidence-strength medium --dependency-pressure low --complexity medium --release-constraint low --decision now --rationale "Asked for directly and low risk."
```

**What it does:** Writes the assessment and a linked decision.

## priozar strategy list

List assessments

```text
priozar strategy list [--decision <label>] [--work <work-id>]
```

| Switch       | Value                     | Required | Description                         |
| ------------ | ------------------------- | -------- | ----------------------------------- |
| `--decision` | now, next, later, backlog | no       | Only assessments with this label.   |
| `--work`     | `<work-id>`               | no       | Only assessments of this work item. |

**What it does:** Reads only.

## priozar strategy show

Show one assessment

```text
priozar strategy show <id>
```

| Argument | Description                            |
| -------- | -------------------------------------- |
| `<id>`   | The assessment id, from strategy list. |

**What it does:** Reads only.

## priozar strategy history

Show every assessment of one work item, oldest first

```text
priozar strategy history <work-id>
```

| Argument    | Description    |
| ----------- | -------------- |
| `<work-id>` | The work item. |

**What it does:** Reads only.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
