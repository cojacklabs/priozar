# priozar.sh website

A static Astro site.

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

Build from the repository root.

```bash
docker build -f apps/website/Dockerfile -t priozar-website .
docker run --rm --read-only -p 8080:8080 priozar-website
```

## Railway setup

Railway's config files are deprecated, so these are service settings.

1. Create a service from the GitHub repository and pick the branch to deploy.
2. Leave **Root Directory** empty: the build needs `docs/` and the root
   `package.json`.
3. Set **Dockerfile Path** to `apps/website/Dockerfile`.
4. Set the healthcheck path to `/`.
5. Add the domain under Networking. Railway sets `PORT`.

## Staging: MCP on the same address

To serve the MCP service at `/mcp` on a staging website, set these variables on
the website service. Leave both unset in production.

- `MCP_UPSTREAM`: the MCP service's private address, for example
  `${{mcp.RAILWAY_PRIVATE_DOMAIN}}:8080`.
- `MCP_PUBLIC_URL`: the address the site should show, for example
  `https://beta.priozar.sh/mcp`. It takes effect on the next build.

## Logo

`brand/logo-source.png` is the supplied artwork, cut to the tile with a
transparent surround. Every icon keeps those corners clear, including the touch
icon, which some browsers show in their tabs. `brand/render-icons.mjs` writes the icons in `public/`
from it. Set `CHROME` if Chrome is not in the macOS Applications folder.

## Theme

The colours are variables at the top of `src/styles/theme.css`. Electric cyan is
for actions and links, neon pink for small marks, and ultraviolet for borders
and dividers only, because it is too faint for text. `test/layout.test.ts`
checks the text contrast.

## Before deploying

Publish `@cojacklabs/priozar`, deploy the MCP service, check each connect guide
in the real client, and confirm the footer matches
`npm view @cojacklabs/priozar version`.
