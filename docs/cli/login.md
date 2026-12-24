# priozar login

Sign in to the hosted service (preview)

Signs this computer in to a hosted Priozar service by confirming a code in your browser. At a terminal, press Enter to open the page. Priozar works without an account: only run this if you were given a server and a client ID.

## Usage

```text
priozar login [--server <url>] [--client-id <id>]
```

## Switches

| Switch        | Value   | Required | Description                                                        |
| ------------- | ------- | -------- | ------------------------------------------------------------------ |
| `--server`    | `<url>` | no       | The service origin. Defaults to PRIOZAR_CLOUD_URL.                 |
| `--client-id` | `<id>`  | no       | The public sign-in client ID. Defaults to PRIOZAR_CLOUD_CLIENT_ID. |

## What it does to the project

Contacts the service and its sign-in server, and stores one sign-in for this computer's user. Changes no project files.

## Notes

- The sign-in is kept in the operating-system credential store. Priozar never writes tokens to a file.
- A sign-in proves who you are. It approves nothing.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
