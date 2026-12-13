# Local MCP server (`priozar mcp`) design

Status: approved by the owner on 2026-12-12. Ships in 0.26.0.

## Intent

An agent should be able to run a Priozar project with nothing installed
beforehand. The client starts the server itself:

```bash
claude mcp add priozar -- npx -y @cojacklabs/priozar mcp
```

Signed-in hosted project memory comes later, once sign-in exists. Until then the
hosted server stays read-only and never sees a project.

## Approaches

| Approach                               | Trade-off                                                         | Result           |
| -------------------------------------- | ----------------------------------------------------------------- | ---------------- |
| `mcp` command in `@cojacklabs/priozar` | Calls the existing command entry point. One package, one version. | Chosen           |
| Move the engine into a shared package  | Cleaner, but a large refactor with no user benefit yet.           | Rejected for now |
| `priozar-mcp` runs the installed CLI   | Needs the CLI anyway and starts a process per call.               | Rejected         |

## Server

- `priozar mcp [--project <directory>]`, over stdio. The project is the
  directory given, or the one the client starts the server in. Some desktop
  clients start servers in `/`, so their guides pass `--project`.
- It offers the hosted server's content and validation tools and resources, plus
  the project tools below, so a user adds one server.
- Each project tool builds a command line and calls the CLI's `main` with a
  captured output. Lifecycle guards and messages are the CLI's own.
- stdout carries only the protocol.

## Project tools

| Tool              | Command                            | Changes files              |
| ----------------- | ---------------------------------- | -------------------------- |
| `project_attach`  | `attach <project>`                 | yes                        |
| `add_work`        | `add feature\|phase\|task\|issue`  | yes                        |
| `project_status`  | `status`                           | no                         |
| `start_work`      | `start <kind> <id>`                | yes                        |
| `pause_work`      | `pause`                            | yes                        |
| `resume_work`     | `resume`                           | yes                        |
| `finish_work`     | `done`                             | yes                        |
| `check_path`      | `check --path`                     | no                         |
| `quality_gate`    | `gate check`                       | yes, runs project commands |
| `record_decision` | `decide`                           | yes                        |
| `project_recap`   | `recap`                            | no                         |
| `explain_why`     | `why`                              | no                         |
| `build_context`   | `context`, then returns the packet | yes                        |

`project_context` (read the last packet) is replaced by `build_context`.

## Safety

- Tools that change files are annotated `readOnlyHint: false`, so clients can
  ask before running them. `quality_gate` also runs the project's own quality
  commands and says so in its description.
- `project_attach` takes no path: it attaches only the server's project.
- There is no shell and no free-form command tool. Text values may not start
  with `--`, so input cannot add options.
- File paths must stay inside the project.

## Results

A tool returns what the command printed. A non-zero exit appends
`(exit code N)`; it is an answer, not a protocol error. Unexpected failures
return `isError`.

## Packaging

The server code stays in `packages/mcp`, which the CLI build bundles. The CLI
gains the MCP SDK and Ajv as dependencies and ships the content bundle.
`packages/mcp` is not published on its own for 0.26.0, and the hosted service is
unchanged.

## Non-goals

Strategy, learning, orchestration and other specialist commands; hosted project
memory; publishing `@cojacklabs/priozar-mcp` separately.
