# priozar.sh website

A static Astro site. The design is in
`docs/planning/0.26/WEB_SITE_DESIGN.md`. Nothing has been deployed.

## Where content comes from

- Client settings and limits: `src/data/clients.ts`.
- Addresses and setup commands: `src/data/site.ts`.
- Docs pages: the Markdown files in `docs/`.
- Footer version: the root `package.json`.

## Commands

```bash
pnpm --filter @cojacklabs/priozar-website dev
pnpm exec turbo run build typecheck test --filter=@cojacklabs/priozar-website
```

## Container

Build from the repository root. Its Railway service uses `railway.json` in this
directory.

```bash
docker build -f apps/website/Dockerfile -t priozar-website .
docker run --rm --read-only -p 8080:8080 priozar-website
```

## Before deploying

Publish `@cojacklabs/priozar`, deploy the MCP service, check each connect guide
in the real client, and confirm the footer matches
`npm view @cojacklabs/priozar version`.
