# priozar update

Check, preview, or apply a global Priozar update

Looks up the latest Priozar version on npm and installs exactly that version. Check the result with priozar version and priozar doctor, then run priozar upgrade to see what the new release asks of your project.

## Usage

```text
priozar update
```

## Examples

```text
priozar update
```

## What it does to the project

Runs npm install for the latest @cojacklabs/priozar, with --global for a global install. It does not change any project.

## Notes

- It takes no arguments.
- It needs npm and network access.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
