# priozar trace

Record and inspect traceability links and impact

Records links between project artifacts, such as a requirement and the work that delivers it, and shows what a change would touch. Use it to answer what is affected if this changes.

## Usage

```text
priozar trace add <source> <relationship> <target>
priozar trace list
priozar trace check
priozar trace impact <artifact> [--depth <n>] [--direction <forward|reverse|both>]
```

## Subcommands

| Subcommand                        | What it does                                 |
| --------------------------------- | -------------------------------------------- |
| [`add`](#priozar-trace-add)       | Record a link between two artifacts          |
| [`list`](#priozar-trace-list)     | Show every recorded link                     |
| [`check`](#priozar-trace-check)   | Check that every linked specification exists |
| [`impact`](#priozar-trace-impact) | Show what an artifact connects to            |

## What it does to the project

add writes a link. The others only read.

## priozar trace add

Record a link between two artifacts

```text
priozar trace add <source> <relationship> <target>
```

| Argument         | Description                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------ |
| `<source>`       | The artifact the link starts from.                                                                     |
| `<relationship>` | A lowercase word such as implements or verifies. Use letters, digits and hyphens, up to 80 characters. |
| `<target>`       | The artifact the link points to.                                                                       |

**What it does:** Writes the link to the project's traceability graph.

## priozar trace list

Show every recorded link

```text
priozar trace list
```

**What it does:** Reads only.

## priozar trace check

Check that every linked specification exists

```text
priozar trace check
```

**What it does:** Reads only. Exit status is an invalid-state status when a link names a specification that is not registered.

## priozar trace impact

Show what an artifact connects to

```text
priozar trace impact <artifact> [--depth <n>] [--direction <forward|reverse|both>]
```

| Argument     | Description                 |
| ------------ | --------------------------- |
| `<artifact>` | The artifact to start from. |

| Switch        | Value                  | Required | Description                                                                                         |
| ------------- | ---------------------- | -------- | --------------------------------------------------------------------------------------------------- |
| `--depth`     | `<n>`                  | no       | How many links to follow. The default is 3.                                                         |
| `--direction` | forward, reverse, both | no       | forward follows links away from the artifact, reverse follows links toward it. The default is both. |

**What it does:** Reads only.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
