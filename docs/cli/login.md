# priozar login

Sign in to the hosted service (preview)

Signs this computer in to the hosted Priozar service by confirming a code in your browser. At a terminal, press Enter to open the page. Priozar works without an account, and the hosted service is a preview for invited people.

## Usage

```text
priozar login [--server <url>]
```

## Switches

| Switch     | Value   | Required | Description                                                                           |
| ---------- | ------- | -------- | ------------------------------------------------------------------------------------- |
| `--server` | `<url>` | no       | Another service's origin. Defaults to PRIOZAR_CLOUD_URL, then https://mcp.priozar.sh. |

## What it does to the project

Contacts the service and its sign-in server, and stores one sign-in for this computer's user. Changes no project files.

## Notes

- The sign-in is kept in the operating-system credential store. Priozar never writes tokens to a file.
- A sign-in proves who you are. It approves nothing.
- Shows your email address and account status, as the service reports them. The address is not stored.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
