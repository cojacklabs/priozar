# Priozar hosted MCP service

The anonymous MCP service. The hosted address `mcp.priozar.sh` also offers an
optional sign-in (preview), which a separate service provides. This one mounts the stateless handler from
`@cojacklabs/priozar-mcp` at `POST /mcp` and serves `GET /healthz` with the
version and content bundle hash. It stores nothing, reads no project, calls no
model and opens no outbound connection.

```bash
pnpm --filter @cojacklabs/priozar-mcp build
pnpm --filter @cojacklabs/priozar-service build
pnpm --filter @cojacklabs/priozar-service start
```

## Settings

| Variable                      | Default | Meaning                                             |
| ----------------------------- | ------- | --------------------------------------------------- |
| `PORT`                        | 8080    | Listening port                                      |
| `ALLOWED_ORIGINS`             | empty   | Comma-separated browser origins; others are refused |
| `TRUSTED_PROXY_HOPS`          | 0       | Proxies that append to `X-Forwarded-For`            |
| `LIMIT_PER_SOURCE_PER_MINUTE` | 600     | Requests per source address                         |
| `LIMIT_PER_TOOL_PER_MINUTE`   | 1200    | Calls of one tool, all callers                      |
| `LIMIT_GLOBAL_PER_MINUTE`     | 3000    | All requests                                        |
| `LIMIT_CONCURRENT`            | 50      | Requests in flight                                  |
| `LIMIT_CONCURRENT_PER_SOURCE` | 20      | Requests in flight from one source                  |
| `REQUEST_TIMEOUT_MS`          | 5000    | Time to receive a request and to answer it          |

Limits are held in memory, so they apply to each instance. Running more than one
instance multiplies them. Request bodies are capped at 64 KiB.

Logs are one JSON line per request: time, route, status, duration, MCP method and
tool name. No bodies, headers or addresses are logged.

## Before the first deployment

- Set `TRUSTED_PROXY_HOPS` from what Railway (and Cloudflare, if used) actually
  sends. Too high lets a caller choose its own rate-limit key; 0 behind a proxy
  puts every caller in one bucket.
- Find which `Origin` values ChatGPT and Claude send, if any, and set
  `ALLOWED_ORIGINS`.
- Tune the limits from load tests.

## Container

Build from the repository root:

```bash
docker build -f apps/service/Dockerfile -t priozar-service .
docker run --rm --read-only -p 8080:8080 priozar-service
```

The image runs as the unprivileged `node` user and needs no writable
filesystem.

## Railway setup

In the service settings, leave **Root Directory** empty, set **Dockerfile
Path** to `apps/service/Dockerfile` and the healthcheck path to `/healthz`.
