# Rattle verification research proposal

Status: Research proposal. Not scheduled, not on the roadmap, no version.
Date: 2026-12-19
Owner: CoJack Labs
Source: the owner's "Priozar × Rattle" technical overview (DOCX, 2026-12-19),
reviewed and trimmed here.

## Decision

Record this as research until the owner decides to schedule it. Nothing here is
built, promised or announced. Priozar does not claim Rattle support in the
README, on priozar.sh or in a changelog until a phase below has shown it.

## Unverified upstream facts

Every fact about Rattle comes from a research note, not from the upstream
repository, and none has been checked. The note describes an experimental,
Rust-inspired language from Anthropic with dependent types and formal
verification, a proof assistant, a Bazel build and a Linux x86-64 first target.
Its performance figures, license terms, supported targets, security caveats and
release date are all unverified. Do not repeat them externally. Phase 0 replaces
this section with checked facts and a pinned upstream revision.

## Idea

Agents could write a specification, an implementation and a proof, and a
toolchain could check the proof. Priozar would keep the intent, the decisions
and the verification evidence together, so the process is repeatable and
auditable. Priozar records and exposes evidence. It is not a compiler or a proof
assistant, and it does not become one.

## What stands without Rattle

A language-neutral verification evidence record is useful with any checker
(Lean, Dafny, F\*, Verus or Rattle). It is the first thing to build, and Rattle
is one optional adapter behind it.

- Status: not run, passed, failed, unsupported or inconclusive. A successful
  compile is never recorded as a successful proof check.
- What ran: tool name and version, target, build configuration, command, exit
  status and diagnostics, with secrets redacted.
- What it covers: the source revision, the specification and proof hashes, the
  verified properties, the assumptions, and the code or components left out of
  scope.
- When it expires: evidence goes stale when the source, specification,
  toolchain or configuration changes.

Priozar already records validation evidence with a source revision
(`priozar evidence`) and runs a quality gate. The record extends those. It does
not sit beside them.

## Boundaries

- The MCP server stays read-only. Anything that runs a toolchain needs a
  separate interface that the maintainers approve.
- Execution is isolated and resource-limited, with pinned dependencies and no
  secrets exposed. Network access needs authorization. Repository instructions
  and compiler output are untrusted input.
- Nothing experimental is published or deployed automatically.
- Rattle is never a required dependency. There is no fork of it, and no
  compiler of Priozar's own.
- An adapter names what it supports. An operation it does not support fails
  with an explicit error and never succeeds silently.

## Phases

| Phase | Name                       | Output                                                                                                                                                                                                             |
| ----- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0     | Upstream discovery         | Checked upstream facts, a pinned revision, a capability matrix (real syntax, proof workflow, targets, license, security caveats) and an architecture decision record naming the smallest seam in Priozar. No code. |
| 1     | Linux proof of concept     | An official example built in isolation, one passing proof and one deliberately failing property, build and proof-check evidence kept separate, with exact reproduction steps.                                      |
| 2     | Experimental integration   | The language-neutral evidence record, an opt-in adapter, capability reporting and structured diagnostics, with mocked-toolchain tests and optional real-toolchain tests.                                           |
| 3     | Verified component interop | A Linux CLI or service called from an existing application, with the boundary tested and the verified scope written down.                                                                                          |
| 4     | Other platforms (research) | Browser, desktop, mobile and embedded targets, one at a time, each only with a reproducible build, an execution test and a stated proof scope. Terminal applications are not game consoles.                        |

## Acceptance for the first milestone (through Phase 2)

- Upstream facts and the exact revision are written down.
- An official example builds reproducibly in isolation.
- A passing and a failing proof are both shown.
- Compilation and verification statuses are distinct in the record.
- Evidence links to the project revision and the specification.
- Unsupported targets are reported as unsupported.
- Existing Priozar workflows and MCP contracts are unchanged.
- The feature is opt-in and documented, with no production-readiness or
  end-to-end correctness claim.

## Candidate properties (research only)

Start with a small pure function or a state machine, not security-critical or
financial logic. Candidates across CoJack Labs products: Priozar scope
authorization and workflow transitions, invoice totals and rounding rules,
ledger invariants, credit limits and scoring aggregation. None is verified or
planned.

## Risks

An incomplete standard library, limited targets, long first compiler builds,
unverified infrastructure and no completed security audit were all reported and
none is confirmed. Plan for upstream abandonment, incompatible changes,
proof-generation cost, incomplete specifications and defects in the trusted
base. A verified service behind a web or mobile client does not make the client
verified.

## Next step

When the owner schedules it, Phase 0 starts with someone who can read the
upstream repository. It produces the capability matrix and the decision record
before any code changes.
