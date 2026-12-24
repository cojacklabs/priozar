import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";

import { afterEach, describe, expect, it } from "vitest";

import { defaultNetwork } from "../src/account/oauth.js";
import type { Session } from "../src/account/vault.js";
import { runCloudCommand } from "../src/commands/cloud.js";

// A fake service and sign-in server on this machine. All values are synthetic.
const servers: Server[] = [];
const folders: string[] = [];
afterEach(async () => {
  for (const server of servers.splice(0)) server.close();
  for (const folder of folders.splice(0))
    await rm(folder, { recursive: true, force: true });
});

interface Request {
  method: string;
  path: string;
  body: string;
  headers: Record<string, unknown>;
}

async function setup(overrides: Record<string, [number, unknown]> = {}) {
  const requests: Request[] = [];
  let url = "";
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      const route = `${request.method} ${request.url}`;
      requests.push({
        method: request.method!,
        path: request.url!,
        body,
        headers: request.headers,
      });
      const memory = "/projects/demo/memory/memory.rules";
      const routes: Record<string, [number, unknown]> = {
        "GET /.well-known/oauth-protected-resource/mcp": [
          200,
          { resource: `${url}/mcp`, authorization_servers: [url] },
        ],
        "GET /.well-known/oauth-authorization-server": [
          200,
          {
            issuer: url,
            device_authorization_endpoint: `${url}/device`,
            token_endpoint: `${url}/token`,
          },
        ],
        "POST /token": [
          200,
          { access_token: "access-secret", refresh_token: "next-refresh" },
        ],
        "PUT /projects/demo": [200, { projectId: "demo" }],
        "GET /projects/demo/memory": [
          200,
          {
            memory: [
              {
                memoryId: "memory.rules",
                revision: 2,
                lastAction: "approved",
                approvedVersion: 1,
              },
            ],
          },
        ],
        [`GET ${memory}`]: [
          200,
          {
            memoryId: "memory.rules",
            revision: 2,
            version: 1,
            content: "Keep\u001b[2J it\nsmall.",
          },
        ],
        [`POST ${memory}/proposals`]: [
          200,
          {
            memoryId: "memory.rules",
            revision: 3,
            version: 2,
            state: "pending",
          },
        ],
        [`POST ${memory}/review`]: [
          201,
          {
            url: `${url}/review/${"a".repeat(43)}`,
            expiresAt: "2030-01-01T00:00:00.000Z",
          },
        ],
      };
      const [status, answer] = overrides[route] ?? routes[route] ?? [404, {}];
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(answer));
    });
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;

  const root = await mkdtemp(path.join(os.tmpdir(), "priozar-cloud-"));
  folders.push(root);
  await mkdir(path.join(root, ".priozar"));

  let session: Session | null = {
    server: url,
    clientId: "client-test",
    refreshToken: "first-refresh",
  };
  const stdout: string[] = [];
  const stderr: string[] = [];
  const offered: string[] = [];
  const run = async (...args: string[]) =>
    runCloudCommand({
      args,
      startDirectory: root,
      network: defaultNetwork,
      offerBrowser: (page) => {
        offered.push(page);
        return Promise.resolve();
      },
      openVault: async () => ({
        probe() {},
        get: () => session,
        set: (next) => (session = next),
        delete: () => (session = null),
      }),
      output: {
        stdout: (value: string) => stdout.push(value),
        stderr: (value: string) => stderr.push(value),
      },
    });
  const link = path.join(root, ".priozar", "cloud.json");
  return {
    offered,
    run,
    root,
    link,
    url,
    requests,
    stdout,
    stderr,
    session: () => session,
  };
}

describe("priozar cloud", () => {
  it("links a folder by name only and keeps the renewed sign-in", async () => {
    const t = await setup();
    expect(await t.run("link", "demo")).toBe(0);
    expect(JSON.parse(await readFile(t.link, "utf8"))).toEqual({
      projectId: "demo",
    });
    expect(t.session()?.refreshToken).toBe("next-refresh");
    expect(t.stdout.join()).not.toContain("secret");
  });

  it("does not link a name the service refuses", async () => {
    const t = await setup({ "PUT /projects/demo": [409, {}] });
    await expect(t.run("link", "demo")).rejects.toThrow(/not available/);
    await expect(readFile(t.link)).rejects.toThrow();
  });

  it("never takes the server from the project file", async () => {
    const t = await setup();
    await writeFile(
      t.link,
      JSON.stringify({ projectId: "demo", server: "https://evil.example" }),
    );
    await expect(t.run("list")).rejects.toThrow(/not valid/);
    expect(t.requests).toEqual([]);
  });

  it("lists and shows, without terminal control characters", async () => {
    const t = await setup();
    await t.run("link", "demo");
    expect(await t.run("list")).toBe(0);
    expect(t.stdout.at(-1)).toContain("approved version 1");
    expect(await t.run("show", "memory.rules")).toBe(0);
    expect(t.stdout.at(-1)).toBe("Keep[2J it\nsmall.");
  });

  it("proposes against the current revision, naming the agent", async () => {
    const t = await setup();
    await t.run("link", "demo");
    await writeFile(path.join(t.root, "rules.md"), "Small changes.\n");
    expect(
      await t.run(
        "propose",
        "memory.rules",
        "--file",
        "rules.md",
        "--agent",
        "agent-a",
        "--session",
        "s1",
      ),
    ).toBe(0);
    const sent = t.requests.at(-1)!;
    expect(JSON.parse(sent.body)).toEqual({
      content: "Small changes.\n",
      expectedRevision: 2,
      replacePending: false,
    });
    expect(sent.headers["x-priozar-agent"]).toBe("agent-a");
    expect(t.stdout.at(-1)).toContain("not approved");
  });

  it("proposes new memory with no revision", async () => {
    const t = await setup({
      "GET /projects/demo/memory": [200, { memory: [] }],
    });
    await t.run("link", "demo");
    await t.run("propose", "memory.rules", "--content", "New.");
    expect(JSON.parse(t.requests.at(-1)!.body).expectedRevision).toBeNull();
  });

  it("explains a change that is already waiting", async () => {
    const t = await setup({
      "POST /projects/demo/memory/memory.rules/proposals": [409, {}],
    });
    await t.run("link", "demo");
    await expect(
      t.run("propose", "memory.rules", "--content", "Other."),
    ).rejects.toThrow(/--replace-pending/);
  });

  it("prints the review page and approves nothing", async () => {
    const t = await setup();
    await t.run("link", "demo");
    expect(await t.run("review", "memory.rules")).toBe(0);
    expect(t.stdout.at(-2)).toContain(`${t.url}/review/`);
    expect(t.stdout.at(-1)).toContain("Press Enter");
    expect(t.offered).toEqual([`${t.url}/review/${"a".repeat(43)}`]);
    expect(t.requests.at(-1)!.body).toBe("");
  });

  it("refuses a review page on another site", async () => {
    const t = await setup({
      "POST /projects/demo/memory/memory.rules/review": [
        201,
        {
          url: `https://evil.example/review/${"a".repeat(43)}`,
          expiresAt: "2030-01-01T00:00:00.000Z",
        },
      ],
    });
    await t.run("link", "demo");
    await expect(t.run("review", "memory.rules")).rejects.toThrow(
      /Unexpected answer/,
    );
  });

  it("checks arguments before contacting anything", async () => {
    const t = await setup();
    for (const args of [
      [],
      ["approve", "memory.rules"],
      ["toString"],
      ["show"],
      ["show", "../secrets"],
      ["list", "--replace-pending"],
      ["propose", "memory.rules"],
      ["propose", "memory.rules", "--content", "x", "--file", "y"],
      ["propose", "memory.rules", "--content", "x", "--agent", "a"],
      ["link", "bad name"],
    ])
      expect(await t.run(...args), args.join(" ")).toBe(2);
    expect(t.requests).toEqual([]);
  });
});
