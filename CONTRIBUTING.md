# Contributing to @cojacklabs/priozar

Thanks for your interest in contributing! Priozar (formerly AutoForge) is an engineering control plane for AI-assisted software work. This guide helps you get set up, make changes confidently, and submit high‑quality pull requests.

## Quick start

- Fork the repo to your GitHub account
- Clone your fork locally and add the upstream remote
- Create a feature branch for your change

```bash
git clone https://github.com/<you>/priozar.git
cd priozar
git remote add upstream https://github.com/cojacklabs/priozar.git
git checkout -b feat/<short-topic>
```

## Dev setup

- Node.js 22 and pnpm 11
- Install dependencies

```bash
pnpm install --frozen-lockfile
npm run build
```

Install the CLI globally to exercise it the way an end user would (`npm install --global @cojacklabs/priozar`), or run it from this checkout via `node bin/priozar.js <command>` while iterating. Most changes here are CLI, package or documentation changes.

## Working philosophy

- Documentation currency: every implementation change must update the relevant documentation before completion — see `docs/PRIOZAR_CLI_REFERENCE.md` for the canonical, currently-maintained command surface, and treat `priozar help`'s own output as the source of truth for what commands actually exist today.

## Local checks

Before opening a PR, please run:

```bash
npm run build              # refresh dist/
npm run typecheck          # tsc --noEmit
npm run format:check       # ensure code style
npm test                   # full test suite
priozar gate check       # run this repo's own retained quality gates, dogfooding the CLI
```

## Commit guidelines

- Follow the Conventional Commits style
- Scope examples: `feat(cli): add load subcommand`, `docs: clarify quality gates`
- Keep commits focused; include rationale and any semantic versioning implications

## Pull request checklist

- [ ] Change is scoped and focused
- [ ] Docs updated (README, `docs/PRIOZAR_CLI_REFERENCE.md`, guides) when behavior changes
- [ ] `npm run build` passes; dist contains expected updates
- [ ] `npm test` and `priozar gate check` pass
- [ ] Linked to any related issue(s) or discussion

## Finding issues

- Look for issues labeled `good first issue` (great for onboarding) and `help wanted`
- If you’re unsure where to start, open a Discussion or comment on an issue to coordinate

## Code of Conduct

Participation in this project is governed by our [Code of Conduct](CODE_OF_CONDUCT.md). Please read it to understand expected behavior.

## License

By contributing, you agree that your contributions will be licensed under the repository’s [MIT License](LICENSE).
