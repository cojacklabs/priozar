# priozar projects

List and register globally known projects

Manages your global list of Priozar projects: what is registered, where it lives, how big its storage is, and its lifecycle. With no subcommand it lists the projects. Put --json and --planned last, as in the usage lines.

## Usage

```text
priozar projects [list [--json]]
priozar projects show <path|project_name> [--json]
priozar projects register <path>
priozar projects update <path> [--name <name>] [--alias <alias>] [--lifecycle <state>] [--retention-days <n>]
priozar projects archive <path>
priozar projects restore <path>
priozar projects relocate <path|project_name> <new-path> [--planned]
priozar projects move <path|project_name> <new-path> [--planned]
priozar projects storage <path> [--json]
priozar projects global-storage <path> [--json]
priozar projects global-export <path> [--json]
priozar projects global-import <path> <bundle> [--json]
priozar projects prune [--dry-run]
```

## Subcommands

| Subcommand                                           | What it does                                             |
| ---------------------------------------------------- | -------------------------------------------------------- |
| [`list`](#priozar-projects-list)                     | List registered projects                                 |
| [`show`](#priozar-projects-show)                     | Show one project: files, work, decisions and metadata    |
| [`register`](#priozar-projects-register)             | Add a project to the registry                            |
| [`update`](#priozar-projects-update)                 | Change a project's name, aliases, lifecycle or retention |
| [`archive`](#priozar-projects-archive)               | Mark a project archived                                  |
| [`restore`](#priozar-projects-restore)               | Mark an archived project active again                    |
| [`relocate`](#priozar-projects-relocate)             | Update the registry after moving a project folder        |
| [`move`](#priozar-projects-move)                     | The same as relocate                                     |
| [`storage`](#priozar-projects-storage)               | Show how much space a project's global storage uses      |
| [`global-storage`](#priozar-projects-global-storage) | Show global storage use per tier                         |
| [`global-export`](#priozar-projects-global-export)   | Print a project's global storage as a JSON bundle        |
| [`global-import`](#priozar-projects-global-import)   | Load a bundle made by global-export                      |
| [`prune`](#priozar-projects-prune)                   | Remove registered projects whose folders are gone        |

## What it does to the project

Most subcommands read or edit the global registry. None change a project's own files.

## priozar projects list

List registered projects

```text
priozar projects list [--json]
```

| Switch   | Value | Required | Description                               |
| -------- | ----- | -------- | ----------------------------------------- |
| `--json` | none  | no       | Print the result as JSON instead of text. |

**What it does:** Reads the global registry only.

## priozar projects show

Show one project: files, work, decisions and metadata

```text
priozar projects show <path|project_name> [--json]
```

| Argument | Description    |
| -------- | -------------- |
| `<path   | project_name>` | A registered project's path, name or alias, as shown by projects list. |

| Switch   | Value | Required | Description                               |
| -------- | ----- | -------- | ----------------------------------------- |
| `--json` | none  | no       | Print the result as JSON instead of text. |

**What it does:** Reads the registry and the project. Changes nothing.

## priozar projects register

Add a project to the registry

```text
priozar projects register <path>
```

| Argument | Description         |
| -------- | ------------------- |
| `<path>` | The project folder. |

**What it does:** Edits the global registry only. attach also initializes the project.

## priozar projects update

Change a project's name, aliases, lifecycle or retention

```text
priozar projects update <path> [--name <name>] [--alias <alias>] [--lifecycle <state>] [--retention-days <n>]
```

| Argument | Description         |
| -------- | ------------------- |
| `<path>` | The project folder. |

| Switch             | Value                                  | Required | Description                                                                                                                        |
| ------------------ | -------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `--name`           | `<name>`                               | no       | The name use and projects show look up.                                                                                            |
| `--alias`          | `<alias>`                              | no       | An extra name for the project. Can be repeated.                                                                                    |
| `--lifecycle`      | active, paused, archived, inaccessible | no       | Anything but active blocks commands that change the project when you reach it with use or --project. Read-only commands still run. |
| `--retention-days` | `<n>`                                  | no       | How long to keep its global storage, from 1 to 3650.                                                                               |

```text
priozar projects update $PWD --name my-app --alias app
```

**What it does:** Edits the project's metadata in the global registry. Give at least one switch.

## priozar projects archive

Mark a project archived

```text
priozar projects archive <path>
```

| Argument | Description         |
| -------- | ------------------- |
| `<path>` | The project folder. |

**What it does:** Sets the lifecycle to archived. Commands that change the project are then blocked when you reach it with use or --project.

## priozar projects restore

Mark an archived project active again

```text
priozar projects restore <path>
```

| Argument | Description         |
| -------- | ------------------- |
| `<path>` | The project folder. |

**What it does:** Sets the lifecycle to active.

## priozar projects relocate

Update the registry after moving a project folder

```text
priozar projects relocate <path|project_name> <new-path> [--planned]
```

| Argument     | Description                  |
| ------------ | ---------------------------- |
| `<path       | project_name>`               | A registered project's path, name or alias, as shown by projects list. |
| `<new-path>` | Where the project now lives. |

| Switch      | Value | Required | Description                                                                                                  |
| ----------- | ----- | -------- | ------------------------------------------------------------------------------------------------------------ |
| `--planned` | none  | no       | Record the intended destination before you move the folder. Run the command again, without it, after moving. |

**What it does:** Updates the registry path, moves the project's global storage, and repairs the project root in the agent contract if there is one. It does not move your folder.

## priozar projects move

The same as relocate

```text
priozar projects move <path|project_name> <new-path> [--planned]
```

| Argument     | Description                  |
| ------------ | ---------------------------- |
| `<path       | project_name>`               | A registered project's path, name or alias, as shown by projects list. |
| `<new-path>` | Where the project now lives. |

| Switch      | Value | Required | Description                                                 |
| ----------- | ----- | -------- | ----------------------------------------------------------- |
| `--planned` | none  | no       | Record the intended destination before you move the folder. |

**What it does:** See relocate.

## priozar projects storage

Show how much space a project's global storage uses

```text
priozar projects storage <path> [--json]
```

| Argument | Description         |
| -------- | ------------------- |
| `<path>` | The project folder. |

| Switch   | Value | Required | Description                               |
| -------- | ----- | -------- | ----------------------------------------- |
| `--json` | none  | no       | Print the result as JSON instead of text. |

**What it does:** Reads only.

## priozar projects global-storage

Show global storage use per tier

```text
priozar projects global-storage <path> [--json]
```

| Argument | Description         |
| -------- | ------------------- |
| `<path>` | The project folder. |

| Switch   | Value | Required | Description                               |
| -------- | ----- | -------- | ----------------------------------------- |
| `--json` | none  | no       | Print the result as JSON instead of text. |

**What it does:** Reads only.

## priozar projects global-export

Print a project's global storage as a JSON bundle

```text
priozar projects global-export <path> [--json]
```

| Argument | Description         |
| -------- | ------------------- |
| `<path>` | The project folder. |

**What it does:** Reads only. The bundle is always printed as JSON.

## priozar projects global-import

Load a bundle made by global-export

```text
priozar projects global-import <path> <bundle> [--json]
```

| Argument   | Description                       |
| ---------- | --------------------------------- |
| `<path>`   | The project folder.               |
| `<bundle>` | The JSON file from global-export. |

| Switch   | Value | Required | Description                          |
| -------- | ----- | -------- | ------------------------------------ |
| `--json` | none  | no       | Print the imported manifest as JSON. |

**What it does:** Writes the bundle into the project's global storage.

## priozar projects prune

Remove registered projects whose folders are gone

```text
priozar projects prune [--dry-run]
```

| Switch      | Value | Required | Description                           |
| ----------- | ----- | -------- | ------------------------------------- |
| `--dry-run` | none  | no       | Only count the inaccessible projects. |

**What it does:** Edits the global registry. It never deletes project files.

---

[All commands](README.md)

_This page is generated from the CLI help registry. `priozar <command> --help` prints the same facts._
