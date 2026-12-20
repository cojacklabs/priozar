# 0.3.6 CLI help: plan

Status: Proposed, assessed `now` (strategy.issue-clean-up-cli-help-for-users-and-ais).
Work item: `issue.clean-up-cli-help-for-users-and-ais`.

## The problem

About 50 commands exist. Only `priozar memory --help` works. Every other command answers `--help` with a usage error and exit code 2, for example `priozar status --help`, `priozar decide --help` and `priozar gate --help`. The only place to learn a switch is the 200-line `priozar help` dump, which a person has to search and an AI has to read whole. 0.3.7 capture would add switches nobody can discover.

## What 0.3.6 delivers

1. `priozar <command> --help` and `-h` for every command: what it does, when to use it, its subcommands, every switch with its value and whether it is required, two or three examples, and what it changes.
2. `priozar <command> <subcommand> --help` where a command has subcommands (`strategy assess`, `learning hypothesis add`).
3. `priozar help <command> [subcommand]` as the same output.
4. Exit code 0 for all help. A wrong switch still exits 2, and now ends with "Run `priozar <command> --help`."
5. One help registry as the single source. It generates the top-level `priozar help`, every per-command help, the `docs/PRIOZAR_CLI_REFERENCE.md` command sections, and the MCP `get_cli_reference` content.
6. A guard test that fails when a command or subcommand has no registry entry, and when a switch the command's code reads is missing from its entry.

## Design

- Registry: a typed data module in `apps/core-cli`. Entry per command: name, one-line summary, group, usage lines, subcommands, options (flag, value placeholder, required, repeatable, allowed values, description), examples, and a "changes files" note.
- Interception: the router answers `-h` or `--help` before dispatching, for the command or subcommand named so far. Arguments after a `--` terminator are never read as help. `use <project> <command> --help` shows help for `use`.
- Top-level `priozar help` becomes a grouped command list. The full dump stays available as `priozar help --all`, because AI sessions already read it.
- Generated reference sections sit between marker comments in `docs/PRIOZAR_CLI_REFERENCE.md`, and a test fails when they are out of date. Prose around them stays hand-written.
- `memory` moves onto the registry. Its current text becomes its first entry.
- Agent-only commands (`credentials`) get an entry that says they need `@cojacklabs/priozar-agent`.

## Risks

- Accuracy. A hand-written switch list drifts from the parser. The guard test checks every `--flag` literal in a command's source against its entry, and I audit the parsers once by hand.
- Exit code change. A script that expected exit 2 from `--help` changes behaviour. Unlikely and arguably a bug fix, so the changelog says it in "Changed" and the upgrade level stays None.
- Size. About 50 entries. I build in this order: lifecycle commands (`status`, `start`, `done`, `pause`, `resume`, `recap`, `decide`, `why`, `add`), then guardrails and checks, then the rest.

## Questions for Colton

1. Should plain `priozar help` become the short grouped list, with `priozar help --all` for the full dump? Recommendation: yes. Per-command help makes the dump redundant for people, and `--all` keeps it for AIs.
2. Should `tui` (deprecated alias for `status`) get help? Recommendation: a one-line entry that points to `status`.
3. Which commands do you use most, so I write those entries first and show you the style before doing all 50? Recommendation: build `status`, `decide` and `strategy` first, show you the output, then continue.

## Not in scope

Shell completion, man pages, changing any command's behaviour, and removing deprecated commands.
