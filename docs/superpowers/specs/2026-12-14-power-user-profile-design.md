# Power-user profile (release 0.2.0)

Status: approved by the owner on 2026-12-14, with exceptions changed to need
owner approval. No code exists. Items marked **(proposed)** were not in the approved plan.

## Intent

A power user states their branch rules, stack and conventions once. Every
project adopts them, agents see them, and drift is reported. The owner's CoJack
Labs standards are the first profile. The feature ships for every Priozar user
and nothing CoJack-specific is built in.

## Goals

- One versioned user profile that projects adopt.
- Agents see the adopted rules in every build context.
- Exceptions are explicit and carry a reason.
- Existing apps are warned; new apps are held to the rules.

## Not in this release

Custom doctrines, stack presets, a portfolio view, accounts and cloud sync.
The profile stores tool names, never keys or secrets. Priozar does not migrate
anyone's auth or database.

## Approaches

1. **A new profile file above projects (chosen).** Always included, checkable,
   local. Costs a new schema and commands.
2. **Extend the project constitution.** Reuses MUST and SHOULD levels, but it
   is per project, so rules would be copied by hand.
3. **Custom doctrines.** Fits the router, but selection is by relevance, so a
   rule may never be shown.

## Profile

`profile.json` in the user state directory (`~/.priozar`, or `~/.autoforge`
where that is the existing one). Separate from `config.json`, which is strict
and versioned on its own.

```json
{
  "schemaVersion": "1",
  "version": 1,
  "rules": [
    {
      "id": "stack.mobile",
      "level": "prefer",
      "statement": "Use the approved mobile framework.",
      "appliesWhen": "mobile",
      "check": { "kind": "dependency", "anyOf": ["example-mobile-sdk"] }
    }
  ],
  "askFirst": ["Replacing a working sign-in or database"]
}
```

- `level`: `must`, `should` or `prefer`.
- `appliesWhen`: `always`, `mobile` or `payments`. A project states which apply
  when it adopts **(proposed)**, since neither can be detected reliably.
- `check.kind`: `dependency` (declared package names), `branches` (named
  branches exist on `origin`) or `manual` (always reported "not verified").
- `version` rises by one on each approved change.

## Commands

| Command                                    | Does                                                |
| ------------------------------------------ | --------------------------------------------------- |
| `profile init`                             | Creates an empty profile                            |
| `profile show`                             | Prints it                                           |
| `profile propose <file>`                   | Stores a proposed change without applying it        |
| `profile approve`                          | Applies the proposal; needs an interactive terminal |
| `profile apply [--mode legacy\|strict]`    | Writes the project copy                             |
| `profile except <rule-id> --reason <text>` | Proposes an exception                               |
| `profile except approve <rule-id>`         | Applies it; needs an interactive terminal           |
| `profile mode <legacy\|strict>`            | Changes mode; needs an interactive terminal         |
| `audit [--json]`                           | Reports each rule                                   |

## Project copy

`state/profile.json` in the project, committed, so cloud sessions, CI and
teammates see it: the adopted rules, profile version, mode, which conditions
apply, and exceptions. `status` says when the user's profile is newer.

`apply` asks for the mode when none is given, suggesting `legacy` for a project
with commits and `strict` for an empty one. Reapplying keeps the mode and
exceptions; an exception for a removed rule is reported.

## Authority

Built-in doctrines, then the profile, then approved project exceptions. An
exception names one rule and gives a reason. Agents may only propose one; it
takes effect when the user approves it from a terminal, and is then recorded as a
decision. A proposed exception does not satisfy a `must` rule, so a `strict`
project keeps failing until it is approved.

In a `legacy` project, new features should still follow the profile where
nothing old conflicts. This is guidance in the build context, not a check.

## Results

| Rule state                      | legacy       | strict       |
| ------------------------------- | ------------ | ------------ |
| Met, excepted or not applicable | pass         | pass         |
| `must` broken                   | warning      | fail         |
| `should` broken                 | warning      | warning      |
| `prefer`                        | not checked  | not checked  |
| Cannot be checked               | not verified | not verified |

`gate check` includes these results. In a `strict` project `done` runs the same
profile check and refuses on a failure; `--no-decision` does not bypass it.
It does not require the whole gate to pass **(proposed)**.

## Agents

`status`, the build context and MCP show the rules, mode and exceptions. The
context always includes them, whatever the objective. MCP gets no tool that
approves a profile or an exception, or changes mode.

## Limits to state in the docs

- The terminal requirement is a guardrail, not a lock: an agent with shell
  access can edit the files, and Git shows it for the project copy only.
- A dependency check shows a package is declared, not that it works.
- A dependency check reads the manifests of the common stacks (Node, PHP,
  Python, Go, Rust, Dart, Ruby, Elixir, Java, Gradle, Swift and .NET). If the
  project has a manifest that Priozar cannot read yet, a missing package is
  reported as not verified, never as failed.

## Errors

An invalid profile or project copy is reported with the failing field and
nothing is written. A project with no copy behaves exactly as today.

## Testing

Tests first for each task: schema rejection, version increments, approval
refused without a terminal, reapply keeping exceptions, every cell of the
results table, `done` refusing in strict and passing in legacy, and MCP exposing
no approval or mode tool.

## Work

Phase `phase.local-profile-and-drift-check`, in order: profile and commands,
adoption, exceptions, agent visibility, audit and gate, strict `done` and
release.
