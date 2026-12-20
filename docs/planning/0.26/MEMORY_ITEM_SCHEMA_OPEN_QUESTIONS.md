# Open questions for the 0.3.5 memory item schema

Status: Input to the 0.3.5 strategy assessment. Nothing here is decided.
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

## Next step

Run the strategy assessment for 0.3.5 with these questions as its agenda, then
record the decisions before the schema is built.
