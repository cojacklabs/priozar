# priozar check

Evaluate work, session, context, and edit guardrails

Checks that the active work, its session and its context packet are in order, and that an edit to a file stays inside the work's scope. Agent hooks call it before every edit. You can also run it by hand.

## Usage

```text
priozar check [--path <file>] [--agent <id>]
priozar check --refresh [--path <file>] [--agent <id>]
priozar check --repair [--refresh]
priozar check --install --agent <id>
priozar check --hook claude
```

## Switches

| Switch      | Value    | Required | Description                                                                                                   |
| ----------- | -------- | -------- | ------------------------------------------------------------------------------------------------------------- |
| `--path`    | `<file>` | no       | Check whether an edit to this file is allowed by the active work's scope.                                     |
| `--agent`   | `<id>`   | no       | The agent making the edit, such as claude. Decides whether the check is hard or advisory.                     |
| `--refresh` | none     | no       | Rebuild the context packet for the active work before checking. Needs healthy active work.                    |
| `--repair`  | none     | no       | Recover missing or damaged local state files before checking.                                                 |
| `--install` | none     | no       | Set up the agent's edit hook in this project, for example .claude/settings.json. Needs --agent.               |
| `--hook`    | claude   | no       | Run as an agent hook: read the tool call JSON from standard input. It cannot be combined with other switches. |

## Examples

```text
priozar check --path src/memory/store.ts
priozar check --install --agent claude
```

## What it does to the project

Reads state and prints a PASS or FAIL report. --refresh rewrites the context packet, --repair recreates local state files, and --install writes the agent's hook settings.

## Notes

- Exit status 0 when allowed, an invalid-state status when a guardrail fails, and 2 for a usage error.
- Each switch may be given once.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
