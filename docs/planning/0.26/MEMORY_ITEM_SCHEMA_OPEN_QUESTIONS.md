# Open questions for the 0.3.5 memory item schema

Status: Decided on 2026-12-20. The owner accepted all eight recommendations in the assessment below.
Date: 2026-12-20
Roadmap row: 0.3.5 Memory item schema, in `PRIOZAR_ORGANIZATION_ROADMAP.md`.

The 0.3.5 schema is a typed memory item with a kind, provenance, a trust status
and a scope, stored as files in the repository. Later releases depend on it:
0.3.6 capture, 0.4.2 the memory API, 0.4.8 the review inbox and 0.4.9 the stale
check. Each question below is cheap to settle now and expensive to change after
a release, because a strict schema makes an older Priozar refuse a newer file.

## Questions

1. **A references field.** Should an item record what it refers to (file paths,
   symbols, decision ids)? 0.4.9 needs it to flag memory whose file is gone. It
   was proposed in the roadmap and not decided. Recommendation to test: add an
   optional list in 0.3.5.
2. **A `person` scope.** Today the scope field covers a project or an
   organization. A `person` value would let an item follow one user across
   projects, which the personal memory proposals need. Does it belong in the
   schema now, or does a personal item live outside the repository?
3. **A `working-preference` kind.** The kinds are learning, convention, how-to,
   gotcha and decision summary. A preference such as "give tasks in short steps"
   fits none of them. Is it a new kind, or a convention with a person scope?
4. **Sensitivity.** Should an item carry a sensitivity label, so a health or
   personal item is never written to a shared repository or synced without a
   person's explicit choice? The capture step in 0.3.6 runs a secret scan, and a
   personal-data check is a separate question.
5. **Where personal items are stored.** A repository is shared. If a `person`
   scope exists, personal items need a location that is not committed, such as
   the user's home directory, and a rule for how they reach a project's context.
6. **Strictness and forward compatibility.** The state metadata schema is strict,
   and an older Priozar refuses an extra field, which is why 0.3.4 stores its
   record in a file of its own. Should memory items tolerate unknown fields, or
   carry a schema version that an older Priozar can skip safely?
7. **Trust status values.** The roadmap lists proposed and approved. Do rejected
   and superseded items need a status, so the inbox in 0.4.8 can show history?
8. **Provenance for an AI author.** The roadmap says a person, or which AI and
   session. How is the session identified without recording more than needed,
   and what does an item record when a person edits an AI's proposal?

## Assessment, 2026-12-20

The strategy call for 0.3.5 is **next**, not now: alignment high, value high,
dependency pressure high, risk, cost, complexity, evidence and release
constraint medium. The owner accepted the answers below on 2026-12-20, so the
call moves to now.

| #   | Recommendation                                                                                                                                                                                                                                     |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Add an optional `references` list in 0.3.5. Each entry has a type (path, symbol or decision) and a value. 0.4.9 cannot flag stale memory without it, and adding it later forces a second schema change.                                            |
| 2   | Reserve `person` as a scope value, and have the repository store refuse it until question 5 is settled. This keeps the enum from changing later without storing personal items in a shared place.                                                  |
| 3   | Do not add a `working-preference` kind yet. Keep the five kinds in the roadmap, and make the kind list extendable under question 6, so a kind can be added in a later release without breaking older installs.                                     |
| 4   | Add an optional `sensitivity` field, `normal` by default and `personal` as the other value. Capture in 0.3.6 refuses to write a `personal` item to the repository store. It is a label only and detects nothing.                                   |
| 5   | Out of 0.3.5. Repository items live in the repository. A store for personal items is part of the personal memory proposals and needs the customer question answered first.                                                                         |
| 6   | Most important. Every item file carries its own `schemaVersion`. Priozar tolerates unknown fields. It skips an item with a newer schema version, with a warning that names the file, and does not fail the command. This avoids the 0.3.4 problem. |
| 7   | Add `rejected` and `superseded` now. A rejected item keeps a reason, and a superseded one names its replacement, so the 0.4.8 inbox can show history. Adding a status later is a breaking change for older installs.                               |
| 8   | Record `{ type: "ai", agent, session }`, where the session is an opaque identifier and no transcript or prompt is kept. When a person edits an AI proposal, keep the proposer and add `editedBy`, so the original author is never overwritten.     |

## Next step

The owner confirms or changes the recommendations above. Then the decisions are
recorded, the 0.3.5 row of the roadmap is updated to match, and the schema is
built.
