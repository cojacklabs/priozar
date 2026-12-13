# Priozar Release Checklist (Human Steps)

The outward-facing steps for Priozar 0.1.0, the first release. **No agent
publishes packages, tags releases, creates repositories or changes DNS.** A
maintainer with the right credentials performs these in order.

Related: [Priozar Brand Migration Guide](PRIOZAR_BRAND_MIGRATION_GUIDE.md).

## Versions

Every Priozar package starts at 0.1.0. AutoForge ended at 0.25.3. Release tags
are `priozar-v<version>`, because plain `v0.1.0` belongs to AutoForge.

## Before publishing

- [ ] `dev` is merged into `main` through a pull request with CI passing.
- [ ] Name, trademark and domain review are complete. Do not announce the name
      until they are.
- [ ] "Unreleased" in the `## [0.1.0]` heading of `CHANGELOG.md` is replaced
      with the release date.

## 1. npm

Sign in as a member of the `@cojacklabs` scope with publish rights and 2FA. Use
`pnpm publish`, which turns workspace ranges into real ones. From the
repository root, on the release commit:

```bash
pnpm install --frozen-lockfile
pnpm --filter @cojacklabs/priozar-protocol publish
pnpm --filter @cojacklabs/priozar-core publish
pnpm --filter @cojacklabs/priozar-sdk publish
pnpm publish                                      # @cojacklabs/priozar
pnpm --filter @cojacklabs/priozar-mcp publish
```

`changeset publish` is not enough: the root CLI package is not a workspace
member. Then verify from an empty directory:

```bash
npm install --global @cojacklabs/priozar
priozar version
autoforge version   # deprecated alias, must still work
```

## 2. Tag

```bash
git tag priozar-v0.1.0 && git push origin priozar-v0.1.0
```

The Release Verification workflow must pass.

## 3. Production

- [ ] Website service: Dockerfile `apps/website/Dockerfile`, healthcheck `/`,
      domain `priozar.sh`. Do not set `MCP_UPSTREAM` or `MCP_PUBLIC_URL`.
- [ ] MCP service: Dockerfile `apps/service/Dockerfile`, healthcheck
      `/healthz`, domain `mcp.priozar.sh`.
- [ ] `TRUSTED_PROXY_HOPS` is measured and set, so each visitor has their own
      rate limit.
- [ ] Delete the unused `@cojacklabs/priozar-agent` service.

## 4. Retire AutoForge

Only after step 1 is verified.

```bash
npm deprecate @cojacklabs/autoforge "AutoForge is no longer supported. Install @cojacklabs/priozar."
```

Run the same for `@cojacklabs/autoforge-core`, `-protocol` and `-sdk` if they
were published. Do not unpublish anything.

The GitHub repository is already renamed to `cojacklabs/priozar`. To show a
notice at the old address, create `cojacklabs/autoforge` with
[this README](AUTOFORGE_DECOMMISSION_NOTICE.md) and archive it. This ends
GitHub's redirect: old links to files stop working, and old clones must run
`git remote set-url origin https://github.com/cojacklabs/priozar.git`.

## Rollback

- npm: publish a patch version; do not unpublish.
- Project state: every `migrate brand` run leaves a `.autoforge.backup-*`
  directory beside the project.
