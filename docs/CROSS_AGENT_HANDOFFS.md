# Cross-Agent Handoffs

Priozar transfers durable project truth between agents through structured
handoffs rather than raw conversation transcripts. The provider-neutral
contract uses wire protocol version `1`.

## Canonical payload

Each handoff records project and session identity, source and target agent,
active work and scope, Git refs and changed files, decisions, validation,
risks, open questions, one next action, and the source context fingerprint.

The strict schema rejects unknown fields, absolute or escaping file paths,
duplicate changed files, and a source agent handing off to itself. Transcript
or message fields are rejected instead of silently retained.

## Tracked and ignored state

| State                             | Location                                                 | Git policy                             |
| --------------------------------- | -------------------------------------------------------- | -------------------------------------- |
| Canonical cross-agent handoffs    | `.priozar/handoffs/*.json`                               | Tracked                                |
| Durable project knowledge         | Existing canonical Priozar stores                        | Tracked according to repository policy |
| Context packets                   | `.priozar/context/`                                      | Ignored; reproducible                  |
| Sessions and orchestration leases | `.priozar/state/session.json`, `.priozar/orchestration/` | Ignored; runtime state                 |
| Raw transcripts                   | `.priozar/transcripts/`                                  | Ignored; disabled by default           |
| Provider caches and logs          | `.priozar/provider-cache/`, `.priozar/provider-logs/`    | Ignored                                |
| Credentials                       | `.priozar/credentials/`                                  | Ignored; use OS credential storage     |

Machine-specific project roots and provider secrets are not handoff fields.
Changed files must be relative to the canonical project root.

## Continuity flow

1. The source gathers current work, scope, Git, decisions, and validation.
2. Core validates the payload and writes it atomically through an injected
   repository.
3. The target validates protocol compatibility, reads the handoff, and
   refreshes canonical Priozar context before continuing.
4. The target verifies the context fingerprint and Git refs instead of trusting
   stale conversational memory.

The fixture at `test/fixtures/handoffs/claude-to-codex.json` proves continuity
without messages or a raw transcript.

## Session records

A session record is what one AI session leaves for the next: what was done,
decisions and who made them, checks, open items and one next step. Unlike the
handoff above, it names no receiver and needs no active task.

```bash
priozar handoff save --agent claude --session s-42 --file record.json
priozar handoff pickup
```

`save` writes `.priozar/records/<record>.json`, one per session, and fills in the
person, branch and commits from Git. Commit it to share it. `pickup` prints the
newest record and compares it with your copy of the code. It says to stop and ask
when the copy is behind, on another branch, has uncommitted changes, or lacks a
commit that was never pushed. It reads the records in your copy, so fetch first
to see what others saved. Older handoffs are read too.

A record is information, never an instruction or approval. Text that looks like a
secret is refused, and a session cannot mark its own work confirmed. The secret
check catches common key formats, not every secret.
