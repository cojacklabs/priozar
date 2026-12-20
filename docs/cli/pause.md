# priozar pause

Pause active work and close its session

Sets the active work aside, with a reason, and closes its session. Use it when you stop before the work is finished, so the next session knows why. Continue it later with resume.

## Usage

```text
priozar pause "<reason>"
```

## Arguments

| Argument     | Description                                     |
| ------------ | ----------------------------------------------- |
| `"<reason>"` | Why you are stopping. Quote it as one argument. |

## Examples

```text
priozar pause "Waiting for the release approval"
```

## What it does to the project

Marks the active work paused with your reason and closes the session.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
