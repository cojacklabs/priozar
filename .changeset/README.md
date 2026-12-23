# Priozar Changesets

Changesets owns independent version planning and package changelog generation
for Priozar's public workspace packages.

Every public-package change must add a changeset:

```bash
pnpm changeset
pnpm release:status
```

Release preparation applies reviewed changesets with `pnpm release:version`.
Publication remains a separate, explicitly approved operation invoked with
`pnpm release:publish` only after all release gates pass.

`@cojacklabs/priozar-agent` and `@cojacklabs/priozar-providers` remain
private experimental packages and are ignored until separately approved for
public release. The root-hosted `@cojacklabs/priozar` Core CLI is not a pnpm workspace
member, so Changesets cannot version it; bump its `package.json` by hand at
release time.
