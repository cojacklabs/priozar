# priozar mcp

Run the local MCP server for this project over stdio

Starts the local MCP server so an AI client can use Priozar's project tools: status, add and start work, check a path, run the quality gate, record decisions, recap and build context. It talks over standard input and output, so start it from the client's configuration, not by hand.

## Usage

```text
priozar mcp [--project <directory>]
priozar mcp --version
priozar mcp --verify
```

## Switches

| Switch      | Value         | Required | Description                                                                                                                      |
| ----------- | ------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `--version` | none          | no       | Print the local MCP build version and exit.                                                                                      |
| `--verify`  | none          | no       | Check this build and discover its local tools in memory without running project operations.                                      |
| `--project` | `<directory>` | no       | The project the server works on. The default is the folder it starts in. Give it when a desktop app starts the server elsewhere. |

## What it does to the project

Serves tools that can change the project, such as starting and finishing work and recording decisions, whenever the client calls them.

## Notes

- Both diagnostic flags exit without starting a stdio server or changing the project. Check priozar_about separately in the connected client.
- In a linked git worktree with no Priozar state, the tools name the main checkout to use.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
