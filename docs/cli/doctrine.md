# priozar doctrine

List doctrines or show doctrine guidance

Doctrines are short guidance documents that Priozar selects for a work session, by keywords, work kind, scope tags and paths. With no name it lists them. With a name it prints the doctrine and when it applies.

## Usage

```text
priozar doctrine
priozar doctrine <name>
```

## Arguments

| Argument | Description                                     |
| -------- | ----------------------------------------------- |
| `<name>` | Optional. A doctrine name or id, from the list. |

## Examples

```text
priozar doctrine
priozar doctrine <name>
```

## What it does to the project

Reads only.

## Notes

- An unknown name exits with status 2.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
