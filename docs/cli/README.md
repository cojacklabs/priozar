# Priozar commands

One page for every command, with each subcommand and every switch. People and AI agents can use the same pages.

## Get help from the CLI

```text
priozar help                      # this list, grouped
priozar help --all                # every command with its usage lines
priozar <command> --help          # one command, in full
priozar <command> <subcommand> -h # one subcommand
priozar help <command>            # the same as --help
```

Help exits with status 0. A usage mistake exits with status 2 and prints the line to run for help.

Every command also accepts `--project <path>` before it, to run in another repository, and `priozar use <name> <command>` to reach a registered project by name.

A value that starts with `--` is read as a switch, so word values so they do not start with two dashes.

## Work lifecycle

| Command                 | What it does                                           |
| ----------------------- | ------------------------------------------------------ |
| [`add`](add.md)         | Create a feature, phase, task, or issue                |
| [`start`](start.md)     | Start a task or issue and open a session               |
| [`done`](done.md)       | Complete active work and close its session             |
| [`pause`](pause.md)     | Pause active work and close its session                |
| [`resume`](resume.md)   | Resume paused work and open a new session              |
| [`recap`](recap.md)     | Summarize current work and session state               |
| [`context`](context.md) | Generate the active work build packet                  |
| [`tui`](tui.md)         | Deprecated compatibility alias for status              |
| [`status`](status.md)   | Show concise project status and relevant next commands |

## Decisions and memory

| Command                 | What it does                                     |
| ----------------------- | ------------------------------------------------ |
| [`why`](why.md)         | Search decision rationale                        |
| [`cloud`](cloud.md)     | Use hosted project memory (preview)              |
| [`decide`](decide.md)   | Record or supersede an architectural decision    |
| [`onboard`](onboard.md) | Introduce a project to a new contributor or AI   |
| [`handoff`](handoff.md) | Build a role-specific brief from approved memory |
| [`memory`](memory.md)   | Capture, review and inspect project memory       |

## Strategy and learning

| Command                   | What it does                                                     |
| ------------------------- | ---------------------------------------------------------------- |
| [`learning`](learning.md) | Record hypotheses, experiments, and product evidence             |
| [`strategy`](strategy.md) | Record explainable strategy assessments and their decision label |

## Guardrails and quality

| Command                           | What it does                                            |
| --------------------------------- | ------------------------------------------------------- |
| [`doctor`](doctor.md)             | Check Priozar installation health                       |
| [`check`](check.md)               | Evaluate work, session, context, and edit guardrails    |
| [`gate`](gate.md)                 | Run retained quality and security checks                |
| [`profile`](profile.md)           | Set your standards and adopt them in a project          |
| [`audit`](audit.md)               | Check the project against its adopted profile           |
| [`evidence`](evidence.md)         | Inspect persisted validation evidence and readiness     |
| [`trace`](trace.md)               | Record and inspect traceability links and impact        |
| [`constitution`](constitution.md) | Manage project constitution rules and governance checks |
| [`domain`](domain.md)             | Manage domain concepts and domain checks                |
| [`doctrine`](doctrine.md)         | List doctrines or show doctrine guidance                |
| [`contract`](contract.md)         | Generate and validate the agent execution contract      |

## Planning and design

| Command                         | What it does                                                      |
| ------------------------------- | ----------------------------------------------------------------- |
| [`twin`](twin.md)               | Generate and query the project digital twin                       |
| [`artifact`](artifact.md)       | Register, inspect, approve, or supersede shared project artifacts |
| [`design`](design.md)           | Validate, import, list, or show design specifications             |
| [`intent`](intent.md)           | Assess intent and generate planning artifacts                     |
| [`research`](research.md)       | Register research artifacts                                       |
| [`knowledge`](knowledge.md)     | List and show intent and research artifacts                       |
| [`planning`](planning.md)       | Inspect generated planning artifacts and freshness                |
| [`workflow`](workflow.md)       | Start, inspect, and advance workflow runs                         |
| [`orchestrate`](orchestrate.md) | Coordinate concurrent agent assignments and scoped leases         |
| [`schemas`](schemas.md)         | List and inspect JSON input schemas                               |
| [`bootstrap`](bootstrap.md)     | Inspect project readiness for structured initialization           |

## Projects and installation

| Command                         | What it does                                                           |
| ------------------------------- | ---------------------------------------------------------------------- |
| [`init`](init.md)               | Initialize Priozar in the current project                              |
| [`attach`](attach.md)           | Initialize and register a project                                      |
| [`detach`](detach.md)           | Remove a project from the global registry                              |
| [`use`](use.md)                 | Run a command against a registered project name                        |
| [`projects`](projects.md)       | List and register globally known projects                              |
| [`agents`](agents.md)           | List supported agent adapters and capabilities                         |
| [`assets`](assets.md)           | List global templates and doctrines                                    |
| [`update`](update.md)           | Check, preview, or apply a global Priozar update                       |
| [`upgrade`](upgrade.md)         | List what an existing project does to take the installed release       |
| [`changelog`](changelog.md)     | Compile documented bugfix and feature-note decisions into CHANGELOG.md |
| [`mcp`](mcp.md)                 | Run the local MCP server for this project over stdio                   |
| [`credentials`](credentials.md) | Manage local Agent provider credentials                                |
| [`version`](version.md)         | Show the installed Priozar version                                     |
| [`help`](help.md)               | Show this command reference                                            |
| [`login`](login.md)             | Sign in to the hosted service (preview)                                |
| [`logout`](logout.md)           | Sign out of the hosted service                                         |
| [`whoami`](whoami.md)           | Show the signed-in account                                             |

For the walkthroughs and the reasoning behind the commands, see the [CLI reference](../PRIOZAR_CLI_REFERENCE.md).

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
