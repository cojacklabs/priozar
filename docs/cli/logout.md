# priozar logout

Sign out of the hosted service

Removes the stored sign-in, then asks the sign-in server to end the session where it supports that.

## Usage

```text
priozar logout
```

## What it does to the project

Removes the stored sign-in. Changes no project files.

## Notes

- The sign-in is kept in the operating-system credential store. Priozar never writes tokens to a file.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
