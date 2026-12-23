# Agent guidance

Priozar is a TypeScript monorepo (pnpm, Turborepo) for a CLI, an SDK, a protocol, an MCP server and the priozar.sh website. It must keep working without an account, a hosted service or a model provider.

## Layout

| Path                      | Holds                                                                            |
| ------------------------- | -------------------------------------------------------------------------------- |
| `src/`, `apps/core-cli/`  | The `priozar` CLI. New CLI code goes in `apps/core-cli`; the root still hosts it |
| `packages/protocol`       | Versioned contracts. Depends on no other Priozar package                         |
| `packages/core`, `sdk`    | Project intelligence, and the supported way to use it from code                  |
| `packages/mcp`            | The MCP server                                                                   |
| `apps/service`, `website` | The hosted anonymous MCP service and the website                                 |
| `apps/agent-cli`          | A historical experiment, not the product direction                               |

`node packages/config/src/check-boundaries.mjs` enforces which package may import which.

## Branches

- Start from `dev` and open pull requests into `dev`. Only a release goes from `dev` into `main`.
- Maintainers merge, tag, publish and deploy. Agents do not.
- Never force-push, or rewrite history, on `main` or `dev`.

## Checks

Use Node.js 22 and pnpm 11. GitHub Actions runs only on pull requests into `main`, so run these before opening one into `dev`:

```bash
pnpm install --frozen-lockfile
pnpm workspace:check
pnpm exec turbo run build typecheck test format:check
pnpm disclosure:check
pnpm mcp:verify
pnpm test:lifecycle
```

`pnpm release:status` also needs a local `main` branch.

## When you change something

- **Behavior:** update the matching docs in the same pull request.
- **A command or switch:** edit the help registry in `apps/core-cli/src/help/`, then run `node scripts/build_cli_docs.mjs` and `node scripts/build_mcp_content.mjs`. Never edit `docs/cli/` by hand.
- **A release entry in `CHANGELOG.md`:** include an `### Upgrade` section. Start each line with **Required:**, **Recommended:** or **None:**.
- **Comments:** follow `docs/CODE_COMMENTING_STANDARD.md`. Every `TODO` or `FIXME` needs a Priozar `task.*` or `issue.*` reference.

## This repository is public

- Never add secrets, customer data, internal plans or the names of unrelated projects. This includes commit messages, issues and pull requests.
- `.priozar/` is local state and stays out of Git, so a fresh clone has no recorded tasks or decisions.
- Agents may propose Priozar memory. Only a person approves it.
