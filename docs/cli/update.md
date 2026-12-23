# priozar update

Check, preview, or apply a global Priozar update

For an npm install, looks up the latest Priozar version on npm and installs exactly that version. A standalone executable is not changed: the command says where to download the latest release. Check the result with priozar version and priozar doctor, then run priozar upgrade to see what the new release asks of your project.

## Usage

```text
priozar update
```

## Examples

```text
priozar update
```

## What it does to the project

For an npm install, runs npm install for the latest @cojacklabs/priozar, with --global for a global install. A standalone executable installs nothing. It does not change any project.

## Notes

- It takes no arguments.
- An npm install needs npm and network access.
- A standalone executable exits with an error after printing where to download.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
