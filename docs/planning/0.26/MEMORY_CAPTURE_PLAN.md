# 0.3.7 Memory capture: plan

Status: Proposed.
Work item: `issue.add-memory-capture-with-a-secret-scan`.

## The problem

0.3.5 defined the memory item and `memory list` and `memory show` read it, but nothing can write one. A person who learns a lesson, or an AI that does, has to hand-write JSON or paste the lesson into the next session. The owner copies prompts between sessions to keep them on the same path. Capture is the first step to ending that: a lesson recorded once in `.priozar/memory/` is read by every later session that clones the repository.

## What 0.3.7 delivers

1. `priozar memory add` records an item written by a person. It lands `approved`, because the person's own act is the approval.
2. `priozar memory propose` records an item written by an AI. It lands `proposed`, with the agent name and an opaque session id as provenance. It is untrusted until a person approves it.
3. `priozar memory approve <id>` and `priozar memory reject <id> --reason <text>` are a person's decisions. `approve` keeps the proposer in provenance and records the approver.
4. A secret scan runs on the title, body and references before any file is written. A hit refuses the write, names the pattern and the field, and never prints the matched text.
5. `priozar memory list` gains `--status <status>` so a person can find what is waiting.
6. `priozar doctor` reports how many proposed items wait for approval.
7. Help, `docs/cli/` pages, the MCP reference and the website pages update through the registry, with the existing guard tests.

## Design

- **Fields:** `--kind`, `--title`, and the body from `--body <text>`, `--body-file <path>` or `--stdin`. Optional `--ref path:<value>`, `symbol:<value>` or `decision:<value>` (repeatable), `--supersedes <id>` on `add`, and `--agent <name>` and `--session <id>` on `propose`. Scope is `project` by default and `organization` by choice. `person` scope and `personal` sensitivity stay refused by the store.
- **Id:** `memory.<slug of the title>`. A taken id gets a numeric suffix. The writer never overwrites a file, which the store already guarantees with the `wx` flag.
- **Secret scan:** the patterns now private to `src/quality/service.ts` move into a shared module that both the quality gate and memory capture use, so there is one list. There is no flag to skip the scan. A false positive is reworded by the person.
- **Approval is a person's act.** `approve` and `reject` refuse unless stdin and stdout are a terminal, and ask for a typed confirmation that shows the item. There is no `--yes`. This stops an AI that runs shell commands from approving its own proposal by accident. It does not stop one that drives a pseudo-terminal on purpose, and the plan does not claim it does. The server-side approval in 0.4.x is the real boundary.
- **Edits by a person** (a later release) keep the proposer and add `editedBy`. 0.3.7 has no edit command: reject and add again.
- **Supersede:** `add --supersedes <id>` marks the old item `superseded` and names the new one, in the same command.

## Risks

- **Secret scan misses.** A pattern list is not proof. The help and docs say the scan is a safety net and that the author remains responsible for what they record.
- **Approval boundary.** See above. The claim is limited to a terminal check.
- **Item sprawl.** Many low-value proposals could bury the useful ones. `list --status proposed` and the doctor count make the queue visible. Pruning waits for 0.4.9.
- **Shared module change.** Moving the patterns must not change what `gate check` flags. The existing tests pin it.

## Questions for Colton

1. Should `memory add` land `approved` directly? Recommendation: yes. A person who types the lesson has approved it, and a second step would make people skip capture.
2. Where does the person's name come from? Recommendation: `git config user.name`, with `--author <name>` to override, and a refusal with a clear message when neither exists. No Priozar-level profile field yet.
3. Is a typed confirmation with no bypass flag acceptable for `approve`? Recommendation: yes, for 0.3.7. It is inconvenient in scripts, which is the point until the server-side approval exists.

## Not in scope

An edit command, the MCP tools (0.3.8), handoff packs (0.3.9), onboarding (0.3.10), import (0.3.11), staleness checks (0.4.9), personal-scope storage, and any sync outside git.
