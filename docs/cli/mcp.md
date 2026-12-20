# priozar mcp

Run the local MCP server for this project over stdio

Starts the local MCP server so an AI client can use Priozar's project tools: status, add and start work, check a path, run the quality gate, record decisions, recap and build context. It talks over standard input and output, so start it from the client's configuration, not by hand.

## Usage

```text
priozar mcp [--project <directory>]
```

## Switches

| Switch      | Value         | Required | Description                                                                                                                      |
| ----------- | ------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `--project` | `<directory>` | no       | The project the server works on. The default is the folder it starts in. Give it when a desktop app starts the server elsewhere. |

## What it does to the project

Serves tools that can change the project, such as starting and finishing work and recording decisions, whenever the client calls them.

## Notes

- In a linked git worktree with no Priozar state, the tools name the main checkout to use.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
