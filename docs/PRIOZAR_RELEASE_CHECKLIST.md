# Priozar Release Checklist (Human Steps)

The outward-facing steps for Priozar 0.1.0, the first release. **No agent
publishes packages, tags releases, creates repositories or changes DNS.** A
maintainer with the right credentials performs these in order.

Related: [Priozar Brand Migration Guide](PRIOZAR_BRAND_MIGRATION_GUIDE.md).

## Automated publishing (preferred)

Pushing a `v<version>` tag, or creating a GitHub release with that tag,
runs the **Release Verification** workflow (`.github/workflows/deploy.yml`):

1. It requires the tagged commit to be reachable from `main`. Use a stable
   `vX.Y.Z` tag without leading zeroes. It checks versions and dependency order,
   runs the gates, packs the five packages, test-installs them and runs
   `npm publish --dry-run` for each.
2. It then **waits** in the protected `npm-release` environment. Nothing is
   published until the required reviewer approves.
3. After approval it publishes exactly the packed files in order (protocol,
   core, sdk, CLI, mcp) with `scripts/release-publish.mjs`, using npm trusted
   publishing. No npm token is stored. A version already on npm is skipped, so a
   failed run can be started again.
4. It installs the published CLI from npm and checks `priozar version`.

### One-time setup (owner only)

- **npm:** for each of the five packages, open the package's **Settings** on
  npmjs.com, then **Trusted publisher**, choose **GitHub Actions** and enter:
  organization or user `cojacklabs`, repository `priozar`, workflow filename
  `deploy.yml`, environment `npm-release`.
  Packages: `@cojacklabs/priozar`, `@cojacklabs/priozar-protocol`,
  `@cojacklabs/priozar-core`, `@cojacklabs/priozar-sdk`,
  `@cojacklabs/priozar-mcp`.
- **GitHub:** in the repository's **Settings**, then **Environments**, create
  `npm-release`, turn on **Required reviewers** and add yourself. Optionally
  limit it to tags matching `v*`.

The manual steps below remain as a fallback.

## Release 0.3.0

Fresh-clone recovery. Same steps with `0.3.0` and the tag `v0.3.0`.

## Release 0.2.1

Search and AI discoverability for the website. Same steps with `0.2.1` and the tag
`v0.2.1`. Search Console and Bing Webmaster Tools verification are owner steps.

## Release 0.2.0

The power-user profile. The steps below apply unchanged with `0.2.0` in place of
`0.1.0` in the package file names and the tag (`v0.2.0`). The five public
packages move together. Production (step 3) needs no change, and step 4 is done.

## App footer and changelog standard

This applies to every CoJack Labs app, including Priozar's own website.

1. Every app has a `/changelog` page that lists each version and what changed, newest first.
2. The footer follows Subnetti's beta footer, for example `© 2026 Subnetti · tagline · v0.9.18 (1fb8de2)`. The app name is plain text. Only the version and short commit are a link, and it goes to `/changelog`.
3. On a beta build, the footer shows the version and the short commit as that one link.
4. In production, Subnetti and Priozar show the version only, with no commit. Every other app shows only a "Changelog" link.

Priozar's website footer meets this standard, and `apps/website/test/` checks it: the name is plain text, only the version is a link, the beta label carries the commit, and production does not.

## Upgrade block

Every release since 0.2.0 has an `### Upgrade` section in `CHANGELOG.md`, and a
test fails when one is missing. Each line starts with **Required:**,
**Recommended:** or **None:**, and says what an existing project does to take
the release. Mark an action required only when leaving it undone breaks the
project or changes what a command does. `priozar upgrade`, the `/upgrade` page
and the `get_upgrade_guide` tool read these lines, so write each one as an
instruction an agent can follow after the user approves.

## Generated command docs

The `docs/cli/` pages, the full `priozar help --all` text and the MCP
`command-<name>` sections all come from the help registry in
`apps/core-cli/src/help/`. When a command or switch changes, edit the registry,
then run `node scripts/build_cli_docs.mjs` and `node scripts/build_mcp_content.mjs`.
`node scripts/build_cli_docs.mjs --check` and the tests fail when a page is stale.

## Working on a version

Work for a version happens on `dev`. Validate the code and revise the docs
there first: tests, format, typecheck, planning check and the gates. The pull
request from `dev` to `main` is the last step of each version, opened once, with
a plain title. Do not open a pull request for each implementation step.

## Versions

Every Priozar package starts at 0.1.0. AutoForge ended at 0.25.3. Release tags
are `v<version>`, such as `v0.3.13`. Tags made before 0.3.13 were renamed
from `priozar-v<version>`. npm provenance for 0.3.12 and earlier still names
the old `priozar-v` tag, which pointed to the same commit.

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
git tag v0.1.0 && git push origin v0.1.0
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
