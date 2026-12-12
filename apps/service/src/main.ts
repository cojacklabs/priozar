import { createApp } from "./app.js";
import { loadConfig } from "./config.js";

const config = loadConfig(process.env);
const server = createApp({
  config,
  log: (entry) => process.stdout.write(`${JSON.stringify(entry)}\n`),
});

server.listen(config.port, () => {
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : null;
  process.stdout.write(`${JSON.stringify({ event: "listening", port })}\n`);
});

for (const signal of ["SIGTERM", "SIGINT"] as const) {
  process.once(signal, () => {
    server.close(() => process.exit(0));
    server.closeIdleConnections();
    setTimeout(() => process.exit(0), 10_000).unref();
  });
}
