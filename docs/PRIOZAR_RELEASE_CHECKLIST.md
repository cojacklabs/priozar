# Priozar Release Checklist (Human Steps)

The outward-facing steps for Priozar 0.1.0, the first release. **No agent
publishes packages, tags releases, creates repositories or changes DNS.** A
maintainer with the right credentials performs these in order.

Related: [Priozar Brand Migration Guide](PRIOZAR_BRAND_MIGRATION_GUIDE.md).

## Release 0.2.1

Search and AI discoverability for the website. Same steps with `0.2.1` and the tag
`priozar-v0.2.1`. Search Console and Bing Webmaster Tools verification are owner steps.

## Release 0.2.0

The power-user profile. The steps below apply unchanged with `0.2.0` in place of
`0.1.0` in the package file names and the tag (`priozar-v0.2.0`). The five public
packages move together. Production (step 3) needs no change, and step 4 is done.

## Versions

Every Priozar package starts at 0.1.0. AutoForge ended at 0.25.3. Release tags
are `priozar-v<version>`, because plain `v0.1.0` belongs to AutoForge.

## Before publishing

- [ ] `dev` is merged into `main` through a pull request with CI passing.
- [ ] Name, trademark and domain review are complete. Do not announce the name
      until they are.
- [x] `CHANGELOG.md` dates 0.1.0 (2026-12-12).

## 1. npm

Sign in as a member of the `@cojacklabs` scope with publish rights and 2FA.
On the release commit, build the five package files and test-install them:

```bash
pnpm install --frozen-lockfile
for name in protocol core sdk mcp; do
  pnpm --filter "@cojacklabs/priozar-$name" build
  pnpm --dir "packages/$name" pack --pack-destination "$PWD/release"
done
pnpm pack --pack-destination "$PWD/release"      # @cojacklabs/priozar
```

Publish exactly those files, in this order:

```bash
for name in protocol core sdk; do
  npm publish "release/cojacklabs-priozar-$name-0.1.0.tgz" --access public
done
npm publish release/cojacklabs-priozar-0.1.0.tgz --access public
npm publish release/cojacklabs-priozar-mcp-0.1.0.tgz --access public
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
