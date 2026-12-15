# Power-user profile Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A user states branch and stack rules once; projects adopt them, agents see them, and drift is reported (release 0.2.0).

**Architecture:** A new `src/profile/` module holds schemas, the user and project stores, and one pure evaluator. The `profile` and `audit` commands, the quality gate, `done`, status, the build context and MCP all read that evaluator, so they cannot disagree.

**Tech Stack:** TypeScript, zod, vitest, the existing atomic state store.

**Spec:** `docs/superpowers/specs/2026-12-14-power-user-profile-design.md`

## Global Constraints

- TDD: each test is run and seen to fail before the code.
- Levels are exactly `must`, `should`, `prefer`; modes `legacy`, `strict`; results `pass`, `warning`, `fail`, `not-verified`.
- Profiles hold tool names, never keys or secrets. Nothing CoJack-specific ships.
- State paths come from `resolveStateDirectoryPath`, so `.autoforge` keeps working.
- A project with no profile copy behaves exactly as in 0.1.0.
- MCP exposes no tool that approves, applies, or changes mode.
- "Interactive" means stdin and stdout are both terminals; commands take an injectable `confirm?: (question: string) => Promise<boolean>`, and no `confirm` without a terminal means refuse.
- Each task starts its Priozar work item and records a decision before `done`.
- Tests run with `npx --no-install vitest run test/<file>`; build with `corepack pnpm build`.

## Review Focus

- An agent picks `legacy` or turns off `mobile`/`payments` to dodge rules: refused without a terminal (Task 2).
- A monorepo declares the dependency in a nested package: counts as met; `node_modules` and `vendor` never do (Task 5).
- A directory that is not a Git repository: branch rules are `not-verified`, never `fail` (Task 5).
- A hand-edited, invalid project copy: `audit`, gate and `done` report the field and fail; they never treat it as absent (Task 5, 6).
- The user's profile is missing on this machine (CI, cloud): the committed copy alone is enough (Task 5).

---

### Task 1: Profile schema, store and commands

Work item: `task.profile-schema-store-and-commands`

**Files:**

- Create: `src/profile/schemas.ts`, `src/profile/store.ts`, `src/commands/profile.ts`, `test/profile-command.test.ts`
- Modify: `src/cli/index.ts`, `apps/core-cli/src/router.ts`, `apps/core-cli/src/help.ts`

**Interfaces (produces):**

- `profileRuleSchema`: `{ id: /^[a-z]+(\.[a-z0-9-]+)+$/, level, statement, appliesWhen: "always"|"mobile"|"payments", check: {kind:"dependency", anyOf: string[]} | {kind:"branches", names: string[]} | {kind:"manual"} }`
- `userProfileSchema`: `{ schemaVersion: "1", version: int>=1, rules: Rule[] (unique ids), askFirst: string[] }`, strict
- `class ProfileStore(homeDirectory = os.homedir())`: `read(): Promise<UserProfile|null>`, `init()`, `propose(rules, askFirst)`, `proposal()`, `approve(): Promise<UserProfile>`
- `runProfileCommand({args, output, startDirectory, homeDirectory?, confirm?}): Promise<ExitCode>`

- [ ] **Step 1: Write the failing tests**

```ts
it("init creates version 1 with no rules");
it("rejects a proposal with a duplicate rule id and writes nothing"); // exit invalidState, names the field
it("propose leaves the approved profile unchanged");
it("approve without a terminal is refused and changes nothing");
it(
  "approve with confirmation applies the proposal as version 2 and removes it",
);
it("rejects unknown keys such as apiKey");
```

- [ ] **Step 2: Run** `npx --no-install vitest run test/profile-command.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement** the interfaces above; files are `profile.json` and `profile.proposed.json`, written atomically. Add the `profile` route and help lines.
- [ ] **Step 4: Run** the same command. Expected: 6 passed.
- [ ] **Step 5: Commit** `feat(profile): add the user profile and its approval`

### Task 2: Adopt a profile in a project

Work item: `task.adopt-a-profile-in-a-project`

**Files:**

- Create: `src/profile/project-store.ts`, `test/profile-apply.test.ts`
- Modify: `src/profile/schemas.ts`, `src/commands/profile.ts`, `apps/core-cli/src/status.ts`

**Interfaces:**

- Consumes: `ProfileStore.read()`
- Produces `projectProfileSchema`: `{ schemaVersion: "1", profileVersion, mode, applies: {mobile: boolean, payments: boolean}, rules, askFirst, exceptions: Exception[] }`
- `ProjectProfileStore(projectRoot).read(): Promise<ProjectProfile|null>` (throws on an invalid file), `.write(profile)` at `state/profile.json`
- `profile apply [--mode legacy|strict] [--mobile] [--payments]`, `profile mode <legacy|strict>`

- [ ] **Step 1: Write the failing tests**

```ts
it("apply copies the approved rules and version into the project");
it("suggests legacy when the project has commits and strict when empty");
it("refuses legacy without a terminal");
it("allows strict without a terminal");
it("mode change without a terminal is refused");
it("reapply keeps mode, applies and exceptions");
it("turning off mobile or payments on reapply needs a terminal");
it("status says when the user profile is newer than the project copy");
```

- [ ] **Step 2: Run** the file. Expected: FAIL.
- [ ] **Step 3: Implement.** `status` appends `Profile: v<n> (<mode>)` to the summary view, plus `— v<m> available` when behind. JSON output is unchanged.
- [ ] **Step 4: Run.** Expected: 8 passed.
- [ ] **Step 5: Commit** `feat(profile): adopt a profile in a project`

### Task 3: Exceptions

Work item: `task.profile-exceptions`

**Files:** Modify `src/profile/schemas.ts`, `src/commands/profile.ts`; Create `test/profile-except.test.ts`

**Interfaces:**

- `Exception`: `{ ruleId, reason, status: "proposed"|"approved", proposedAt, approvedAt: string|null, decisionId: string|null }`
- `profile except <rule-id> --reason <text>`, `profile except approve <rule-id>`
- Consumes: `DecisionService.record`

- [ ] **Step 1: Write the failing tests**

```ts
it("records a proposal with status proposed and no decision");
it("refuses an unknown rule id or an empty reason");
it("approve without a terminal is refused");
it(
  "approve marks it approved and records one decision that names the rule and reason",
);
it("a new proposal does not replace an approved exception");
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** The decision uses scope `profile`, keyword `profile-exception`.
- [ ] **Step 4: Run.** Expected: 5 passed.
- [ ] **Step 5: Commit** `feat(profile): propose and approve exceptions`

### Task 4: Evaluator, `audit` and gate

Work item: `task.audit-command-and-gate-check` (runs before "show rules to agents": both need the evaluator)

**Files:**

- Create: `src/profile/evaluate.ts`, `src/profile/inspect.ts`, `src/commands/audit.ts`, `test/profile-audit.test.ts`
- Modify: `src/quality/service.ts`, `src/cli/index.ts`, `apps/core-cli/src/router.ts`, `apps/core-cli/src/help.ts`

**Interfaces:**

- `inspectProject(root): Promise<{ dependencies: Set<string>; branches: Set<string> | null }>`
- `evaluateProfile(profile: ProjectProfile, facts): RuleResult[]` where `RuleResult = { ruleId, level, result, reason }`; pure
- `checkProjectProfile(root): Promise<RuleResult[] | null>` (null when there is no copy)
- `audit [--json]`: exit `conflict` when any result is `fail`, else success

- [ ] **Step 1: Write the failing tests**

```ts
it.each(cells)("returns %s for %s in %s mode"); // every row of the spec's results table
it("does not check a prefer rule");
it("a proposed exception leaves a must rule failing in strict"); // result "fail"
it("an approved exception passes");
it("skips a mobile rule when the project is not a mobile app");
it("finds a dependency in a nested package.json and in composer.json");
it("ignores node_modules and vendor");
it("reports branch rules as not-verified outside Git");
it("works with no user profile on the machine");
it("fails and names the field for an invalid project copy");
it("gate check includes a profile result only when a copy exists");
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** Branches come from `git for-each-ref refs/heads refs/remotes/origin`. The gate gets one check, id `profile`: `fail` if any rule fails, else `warning` if any warns, else `pass`.
- [ ] **Step 4: Run** this file and `test/gate*.test.ts`. Expected: all pass.
- [ ] **Step 5: Commit** `feat(profile): add audit and the gate check`

### Task 5: Show rules to agents

Work item: `task.show-profile-rules-to-agents`

**Files:**

- Modify: `src/context/schemas.ts`, `src/context/packet.ts`, `src/commands/context.ts`, `src/mcp/tools.ts`
- Test: `test/profile-context.test.ts`, existing MCP tool tests (tool count rises by 2)

**Interfaces:**

- `contextSelectionSchema.profile?: ProjectProfile`, rendered under `## Profile`
- MCP: `profile_audit` (runs `audit`, read-only); `propose_profile_exception({ruleId, reason})` (runs `profile except`, writes)

- [ ] **Step 1: Write the failing tests**

```ts
it(
  "build context lists every rule, the mode and approved exceptions whatever the objective",
);
it("marks a proposed exception as not yet in effect");
it(
  "tells a legacy project that new features follow the profile where nothing old conflicts",
);
it("adds no profile section without a copy");
it("MCP offers no tool that approves, applies or changes mode");
it("MCP propose_profile_exception leaves the rule failing");
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.** The profile section is never dropped for budget.
- [ ] **Step 4: Run** these and `packages/mcp` tests. Expected: all pass.
- [ ] **Step 5: Commit** `feat(profile): show the rules to agents`

### Task 6: Strict `done`, docs, release

Work item: `task.block-done-in-strict-projects-and-release-0-2-0`

**Files:**

- Modify: `src/commands/done.ts`, `docs/PRIOZAR_CLI_REFERENCE.md`, `docs/QUICKSTART.md`, `CHANGELOG.md`
- Create: `test/profile-done.test.ts`, a `.changeset/` entry

**Interfaces:** Consumes `checkProjectProfile`.

- [ ] **Step 1: Write the failing tests**

```ts
it("done refuses in strict with a broken must rule and leaves the work active");
it("--no-decision does not bypass it and records no skip decision");
it("done succeeds in legacy with the same break");
it("done succeeds in strict once the exception is approved");
it("done is unchanged without a project copy");
it("done refuses on an invalid project copy");
```

- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the check before any write in `runDoneCommand`, listing each failing rule and returning `invalidState`.
- [ ] **Step 4: Run** `corepack pnpm test`. Expected: 0 failures.
- [ ] **Step 5: Document** the commands and the two limits from the spec; run `node scripts/build_mcp_content.mjs`; add the changeset for 0.2.0.
- [ ] **Step 6: Commit** `feat(profile): block done in strict projects`

Publishing, tagging and merging to `main` are the owner's steps and are not part of this plan.
