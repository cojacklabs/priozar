# Priozar Documentation

This page is the navigation entry point for humans and coding agents. Use it to
distinguish current operational guidance from historical design records.

The installed CLI is authoritative for exact syntax:

```bash
priozar version
priozar help
priozar schemas list
```

## Start Here

| Need                                                         | Read                                                              |
| ------------------------------------------------------------ | ----------------------------------------------------------------- |
| Install Priozar and complete a first work item               | [Quickstart](QUICKSTART.md)                                       |
| Assign Claude, Codex, Cursor, Gemini, Grok, or another agent | [Agent Setup Guide](PRIOZAR_AGENT_SETUP_GUIDE.md)                 |
| Decide which capability to use for a prompt                  | [Agentic AI Guide](PRIOZAR_AGENTIC_AI_GUIDE.md)                   |
| Look up exact CLI syntax                                     | [CLI Reference](PRIOZAR_CLI_REFERENCE.md)                         |
| Bootstrap a product idea through gated artifacts             | [Bootstrap Pipeline](BOOTSTRAP_PIPELINE.md)                       |
| Transfer work between agents                                 | [Cross-Agent Handoffs](CROSS_AGENT_HANDOFFS.md)                   |
| Understand durable versus operational state                  | [Governance and Memory](GOVERNANCE_AND_MEMORY.md)                 |
| Migrate an existing repository to Priozar                    | [Priozar Brand Migration Guide](PRIOZAR_BRAND_MIGRATION_GUIDE.md) |
| Release the rename (npm, GitHub, domain)                     | [Priozar Release Checklist](PRIOZAR_RELEASE_CHECKLIST.md)         |
| Configure local model credentials                            | [Local Provider Credentials](LOCAL_PROVIDER_CREDENTIALS.md)       |
| Apply durable code-commenting governance                     | [Code Commenting Standard](CODE_COMMENTING_STANDARD.md)           |

## Continuous Workflow

1. Capture and assess an idea with `intent`.
2. Register evidence and provenance with `research` and `knowledge`.
3. Check `constitution`, `domain`, and applicable doctrines.
4. Validate and import design specifications with `design`.
5. Generate planning artifacts or create features, phases, tasks, and issues.
6. Record explainable priority with `strategy`.
7. Start scoped work and resolve `context --explain`.
8. Validate edits with `check` and `gate check`.
9. Record decisions and evidence before `done`.
10. Use `recap`, handoffs, orchestration, and the twin to continue with another
    person, agent, machine, or session.

Do not use raw conversational transcripts as the source of truth. Persist the
decisions, active work, changed files, validation, risks, open questions, and
next action that another participant needs.

## 0.1.0 Release

- [Priozar Release Checklist](PRIOZAR_RELEASE_CHECKLIST.md)
- [Priozar Brand Migration Guide](PRIOZAR_BRAND_MIGRATION_GUIDE.md)
- [Changelog](../CHANGELOG.md)

## Specialist References

- `docs/ai/` contains companion operating playbooks. Its README identifies
  which guidance remains current.
- `docs/prd/` contains product requirements.
- `docs/blueprint/` contains product and technical blueprints.
- `docs/uiux/` contains UI/UX references.
- `docs/observability/` and `docs/perf/` contain operational guidance.

## Historical Material

Development plans, specifications and prior implementation records are kept in
a private repository, not here. Older documents that remain in this repository
may mention commands or architecture that no longer exist. Treat them as
historical evidence; never copy command syntax from them without confirming it
through `priozar help` or the current CLI reference.

The root-level `docs/AUTOFORGE_*.md`, `ORCHESTRATOR_CONTEXT.md` and
`PROMPT_HANDBOOK.md` are v0.3-era design records written before the rename to
Priozar. They keep their original names and wording as history.
