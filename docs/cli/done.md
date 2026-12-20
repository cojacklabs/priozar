# priozar done

Complete active work and close its session

Completes the active task or issue and closes its session. It refuses unless a decision is linked to the work. In a strict project it also refuses while the project breaks its adopted profile.

## Usage

```text
priozar done [--no-decision "<reason>"]
```

## Switches

| Switch          | Value      | Required | Description                                                                                                              |
| --------------- | ---------- | -------- | ------------------------------------------------------------------------------------------------------------------------ |
| `--no-decision` | `<reason>` | no       | Close the work without a decision. Priozar records a skip-reason decision with your reason, so the bypass stays visible. |

## Examples

```text
priozar done
priozar done --no-decision "Docs-only typo, nothing to decide"
```

## What it does to the project

Marks the active work completed and closes the session. With --no-decision it also writes a skip-reason decision.

## Notes

- Run priozar decide --work <id> first, so the reason for the change is recorded.
- Exit status 2 for an unexpected argument, and an invalid-state status when no decision is linked or the profile blocks closing.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
