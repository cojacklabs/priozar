import assert from "node:assert/strict";
import { createServer } from "node:http";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import {
  createStreamableHttpHandler,
  loadContentBundle,
} from "../packages/mcp/dist/index.js";

const beta = process.argv[2] === "--beta";
assert.deepEqual(
  process.argv.slice(2),
  beta ? ["--beta"] : [],
  "Usage: pnpm mcp:verify [--beta]",
);
const bundle = loadContentBundle();
const latest = bundle.upgrades.at(-1);
const previous = bundle.upgrades.at(-2);
for (const dir of [
  ".",
  "packages/core",
  "packages/sdk",
  "packages/protocol",
  "packages/mcp",
]) {
  const pkg = JSON.parse(readFileSync(dir + "/package.json", "utf8"));
  assert.equal(pkg.version, latest.version, pkg.name);
}
const publicTools = [
  "priozar_about",
  "list_doctrines",
  "get_doctrine",
  "list_schemas",
  "get_schema",
  "get_cli_reference",
  "get_setup_guide",
  "get_upgrade_guide",
  "generate_agent_instructions",
  "validate_input",
  "search_docs",
].sort();
async function verify(url, expectedSchemas) {
  const client = new Client({
    name: "priozar-contract",
    version: latest.version,
  });
  try {
    await client.connect(
      new StreamableHTTPClientTransport(url, {
        requestInit: { redirect: "error" },
      }),
    );
    const { tools, nextCursor } = await client.listTools();
    assert(!nextCursor, "Unexpected additional public tools");
    const schemas = Object.fromEntries(
      tools.map((t) => [t.name, t.inputSchema]),
    );
    assert.deepEqual(Object.keys(schemas).sort(), publicTools);
    assert.equal(tools.length, publicTools.length);
    assert(tools.every((t) => t.annotations?.readOnlyHint === true));
    if (expectedSchemas)
      assert.deepEqual(
        schemas,
        expectedSchemas,
        "Beta tool input schemas differ from local build",
      );
    const called = new Set();
    async function call(name, args = {}) {
      const r = await client.callTool({ name, arguments: args });
      assert(!r.isError, name + " failed");
      const text = r.content[0]?.text;
      assert(text?.length, name);
      called.add(name);
      return text;
    }
    const json = async (...args) => JSON.parse(await call(...args));
    const about = await json("priozar_about");
    assert.equal(about.version, latest.version);
    assert.equal(about.bundleHash, bundle.hash);
    assert.equal(about.tier, "anonymous");
    assert.equal(about.readOnly, true);
    assert.deepEqual(about.tools.sort(), publicTools);
    const ids = await json("list_schemas");
    assert.deepEqual(
      ids,
      bundle.schemas.map((s) => s.id),
    );
    for (const { id, schema } of bundle.schemas)
      assert.deepEqual(await json("get_schema", { id }), schema, id);
    assert.deepEqual(
      (await json("list_doctrines")).map((d) => d.name),
      bundle.doctrines.map((d) => d.name),
    );
    assert.equal(
      await call("get_doctrine", { name: "scope" }),
      bundle.doctrines.find((d) => d.name === "scope").content,
    );
    assert.match(await call("get_setup_guide", { agent: "codex" }), /codex/i);
    assert.equal(
      (await json("generate_agent_instructions", { agent: "codex" })).files[0]
        .path,
      "AGENTS.md",
    );
    const sections = await json("get_cli_reference");
    assert.deepEqual(
      schemas.get_cli_reference.properties.section.enum,
      sections.map((s) => s.id),
    );
    assert.match(
      await call("get_cli_reference", { section: "command-memory" }),
      /memory import/,
    );
    assert(
      (await json("search_docs", { query: "memory import" })).results.some(
        (r) => r.source.includes("command-memory"),
      ),
    );
    const upgrade = await json("get_upgrade_guide", { from: previous.version });
    assert.deepEqual(upgrade, {
      from: previous.version,
      to: latest.version,
      steps: [latest],
    });
    assert.deepEqual(
      (await json("get_upgrade_guide", { from: latest.version })).steps,
      [],
    );
    assert(
      (
        await client.callTool({
          name: "get_upgrade_guide",
          arguments: { from: "latest" },
        })
      ).isError,
    );
    const schema = "intent-register";
    const invalid = await json("validate_input", { schema, input: {} });
    assert.equal(invalid.valid, false);
    assert.match(invalid.errors[0].message, /\bid\b/);
    const input = {
      id: "architecture.example",
      type: "architecture",
      name: "Example",
      description: "Synthetic record",
      relationships: {},
      tags: [],
      source: "fixture",
      updatedAt: "2026-12-21T00:00:00Z",
      content: "Sample",
    };
    assert.equal((await json("validate_input", { schema, input })).valid, true);
    // Read-only check with no project identifiers or user data.
    const denied = await client.callTool({
      name: "list_memory",
      arguments: {},
    });
    assert.equal(denied.isError, true);
    assert.deepEqual([...called].sort(), publicTools);
    console.log(
      url.origin,
      about.version,
      about.bundleHash,
      called.size,
      "public tools verified",
    );
    return schemas;
  } finally {
    await client.close();
  }
}
const handle = createStreamableHttpHandler({ allowedOrigins: [] });
const server = createServer((req, res) => void handle(req, res));
server.listen(0, "127.0.0.1");
let schemas;
try {
  await once(server, "listening");
  schemas = await verify(
    new URL("http://127.0.0.1:" + server.address().port + "/mcp"),
  );
} finally {
  server.close();
  server.closeAllConnections();
}
if (beta) {
  const origin = "https://beta.priozar.sh";
  await verify(new URL("/mcp", origin), schemas);
  for (const path of ["/agents.md", "/connect.md", "/upgrade.md"]) {
    const res = await fetch(origin + path, {
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    assert.equal(res.status, 200, path);
    const text = await res.text();
    assert(
      text.includes(
        path === "/upgrade.md" ? latest.version : origin + "/upgrade.md",
      ),
      path,
    );
  }
  console.log("Beta guides verified");
}
