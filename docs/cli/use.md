# priozar use

Run a command against a registered project name

Runs any Priozar command in a registered project without changing directory. It is the same as passing --project <path> for the project with that name.

## Usage

```text
priozar use <project-name> <command> [arguments]
```

## Arguments

| Argument         | Description                                    |
| ---------------- | ---------------------------------------------- |
| `<project-name>` | The project's name, as shown by projects list. |
| `<command>`      | Any Priozar command and its arguments.         |

## Examples

```text
priozar use my-app status
```

## What it does to the project

Whatever the command you run does, in that project.

## Notes

- The name must match exactly one registered project.
- Only a help switch directly after use shows this page. After the project name, a help switch asks for help on the command that follows.
- Every command also accepts --project <path> to run in another folder.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
