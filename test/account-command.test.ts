import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

import { afterEach, describe, expect, it } from "vitest";

import { link } from "../src/account/browser.js";
import { defaultNetwork } from "../src/account/oauth.js";
import { sessionVault, type Session } from "../src/account/vault.js";
import { runAccountCommand } from "../src/commands/account.js";

// A fake service and sign-in server on this machine. All values are synthetic.
interface Fake {
  url: string;
  requests: { path: string; form: Record<string, string>; auth?: string }[];
  tokenAnswers: [number, object][];
  overrides: Record<string, [number, object]>;
}

const servers: Server[] = [];
afterEach(() => {
  for (const server of servers.splice(0)) server.close();
});

async function fake(): Promise<Fake> {
  const state: Fake = {
    url: "",
    requests: [],
    tokenAnswers: [],
    overrides: {},
  };
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (chunk) => (body += chunk));
    request.on("end", () => {
      const path = request.url ?? "";
      state.requests.push({
        path,
        form: Object.fromEntries(new URLSearchParams(body)),
        ...(request.headers.authorization
          ? { auth: request.headers.authorization }
          : {}),
      });
      const routes: Record<string, () => [number, object]> = {
        "/.well-known/oauth-protected-resource/mcp": () => [
          200,
          {
            resource: `${state.url}/mcp`,
            authorization_servers: [state.url],
          },
        ],
        "/.well-known/oauth-authorization-server": () => [
          200,
          {
            issuer: state.url,
            device_authorization_endpoint: `${state.url}/device`,
            token_endpoint: `${state.url}/token`,
            revocation_endpoint: `${state.url}/revoke`,
          },
        ],
        "/cli": () => [200, { clientId: "client-a" }],
        "/device": () => [
          200,
          {
            device_code: "device-secret",
            user_code: "ABCD-EFGH",
            verification_uri: `${state.url}/activate`,
            expires_in: 300,
            interval: 1,
          },
        ],
        "/token": () =>
          state.tokenAnswers.shift() ?? [400, { error: "invalid_grant" }],
        "/revoke": () => [200, {}],
        "/whoami?include=account": () => [
          200,
          { subjectId: "user_a", organizationId: "org-a" },
        ],
      };
      const [status, answer] = state.overrides[path] ??
        routes[path]?.() ?? [404, {}];
      response.writeHead(status, { "content-type": "application/json" });
      response.end(JSON.stringify(answer));
    });
  });
  servers.push(server);
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  state.url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  return state;
}

function setup() {
  let stored: string | null = null;
  let clock = 0;
  const waits: number[] = [];
  const out: string[] = [];
  const err: string[] = [];
  const vault = sessionVault({
    getPassword: () => stored,
    setPassword: (value) => void (stored = value),
    deletePassword: () => ((stored = null), true),
  });
  const offered: string[] = [];
  let stopped = 0;
  const run = (
    command: "login" | "logout" | "whoami",
    args: string[] = [],
    env: Record<string, string> = {},
  ) =>
    runAccountCommand({
      command,
      args,
      env,
      output: {
        stdout: (line) => void out.push(line),
        stderr: (line) => void err.push(line),
      },
      network: {
        fetch: defaultNetwork.fetch,
        now: () => clock,
        sleep: async (ms) => {
          waits.push(ms);
          clock += ms;
        },
      },
      openVault: async () => vault,
      offerBrowser: (url) => {
        offered.push(url);
        return () => void stopped++;
      },
    });
  return {
    run,
    out,
    err,
    waits,
    offered,
    stopped: () => stopped,
    text: () => [...out, ...err].join("\n"),
    session: (): Session | null => vault.get(),
    seed: (session: Session) => vault.set(session),
  };
}

const granted = (access: string, refreshToken: string): [number, object] => [
  200,
  { access_token: access, refresh_token: refreshToken },
];
const login = (service: Fake) => ["--server", service.url];

describe("links", () => {
  it("are clickable only at a terminal", () => {
    const url = "https://example.com/activate";
    expect(link(url, false)).toBe(url);
    expect(link(url, true)).toBe(`\x1b]8;;${url}\x1b\\${url}\x1b]8;;\x1b\\`);
  });
});

describe("account commands", () => {
  it("signs in with a device code and stores only the refresh token", async () => {
    const service = await fake();
    service.tokenAnswers.push(
      [400, { error: "authorization_pending" }],
      [400, { error: "slow_down" }],
      granted("access-secret", "refresh-secret"),
    );
    const cli = setup();

    expect(await cli.run("login", login(service))).toBe(0);

    expect(cli.session()).toEqual({
      server: service.url,
      clientId: "client-a",
      refreshToken: "refresh-secret",
    });
    expect(cli.waits).toEqual([1000, 1000, 6000]);
    expect(cli.text()).toContain("ABCD-EFGH");
    expect(cli.offered).toEqual([`${service.url}/activate`]);
    expect(cli.stopped()).toBe(1);
    expect(cli.text()).toContain("Press Enter");
    expect(cli.out.at(-1)).toContain("Organization: org-a");
    expect(cli.out.at(-1)).not.toContain("user_a");
    expect(cli.text()).not.toMatch(/secret/);
    const device = service.requests.find((entry) => entry.path === "/device");
    expect(device?.form).toEqual({
      client_id: "client-a",
      scope: "openid email offline_access",
      resource: `${service.url}/mcp`,
    });
  });

  it("takes the server from the environment", async () => {
    const service = await fake();
    service.tokenAnswers.push(granted("access", "refresh"));
    const cli = setup();
    expect(await cli.run("login", [], { PRIOZAR_CLOUD_URL: service.url })).toBe(
      0,
    );
  });

  it("signs in to the hosted service when nothing names another", async () => {
    const asked: string[] = [];
    const run = runAccountCommand({
      command: "login",
      args: [],
      env: {},
      output: { stdout: () => {}, stderr: () => {} },
      network: {
        ...defaultNetwork,
        sleep: async () => {},
        fetch: async (input) => {
          asked.push(String(input));
          throw new Error("offline");
        },
      },
      openVault: async () => ({
        probe() {},
        get: () => null,
        set() {},
        delete() {},
      }),
    });
    await expect(run).rejects.toThrow(/Could not reach mcp.priozar.sh/);
    // Tried three times, and only ever at the hosted service.
    expect(asked).toEqual(
      Array(3).fill(
        "https://mcp.priozar.sh/.well-known/oauth-protected-resource/mcp",
      ),
    );
  });

  it("says when a service has no command-line sign-in", async () => {
    const service = await fake();
    service.overrides["/cli"] = [404, {}];
    const cli = setup();
    await expect(cli.run("login", login(service))).rejects.toThrow(
      /does not offer command-line sign-in/,
    );
    expect(cli.session()).toBeNull();
  });

  it("needs a sign-in before whoami, and takes no unknown option", async () => {
    const cli = setup();
    expect(await cli.run("whoami")).not.toBe(0);
    expect(await cli.run("logout")).toBe(0);
    expect(await cli.run("whoami", ["--server", "x"])).toBe(2);
    expect(await cli.run("login", ["--client-id", "c"])).toBe(2);
  });

  it("shows the email and status the service reports", async () => {
    const service = await fake();
    service.tokenAnswers.push(granted("access-2", "refresh-2"));
    service.overrides["/whoami?include=account"] = [
      200,
      {
        subjectId: "user_a",
        organizationId: "org-a",
        status: "active",
        email: "person@example.com",
      },
    ];
    const cli = setup();
    cli.seed({ server: service.url, clientId: "c", refreshToken: "refresh-1" });

    expect(await cli.run("whoami")).toBe(0);

    expect(cli.out.at(-1)).toContain(
      "Email: person@example.com\nStatus: active\nOrganization: org-a",
    );
  });

  it("keeps the newest refresh token after whoami", async () => {
    const service = await fake();
    service.tokenAnswers.push(granted("access-2", "refresh-2"));
    const cli = setup();
    cli.seed({
      server: service.url,
      clientId: "client-a",
      refreshToken: "refresh-1",
    });

    expect(await cli.run("whoami", ["--json"])).toBe(0);

    expect(cli.session()?.refreshToken).toBe("refresh-2");
    expect(JSON.parse(cli.out.join(""))).toEqual({
      server: service.url,
      subjectId: "user_a",
      organizationId: "org-a",
    });
    expect(service.requests.at(-1)?.auth).toBe("Bearer access-2");
  });

  it("stores nothing when the account is refused", async () => {
    const service = await fake();
    service.tokenAnswers.push(granted("access", "refresh"));
    service.overrides["/whoami?include=account"] = [
      403,
      { error: "forbidden" },
    ];
    const cli = setup();
    await expect(cli.run("login", login(service))).rejects.toThrow(
      /not an active member/,
    );
    expect(cli.session()).toBeNull();
  });

  it("names the refused account when the sign-in server says who", async () => {
    const service = await fake();
    const claims = Buffer.from(
      JSON.stringify({ email: "person@example.com" }),
    ).toString("base64url");
    service.tokenAnswers.push([
      200,
      {
        access_token: "access",
        refresh_token: "refresh",
        id_token: `header.${claims}.signature`,
      },
    ]);
    service.overrides["/whoami?include=account"] = [
      403,
      { error: "forbidden" },
    ];
    const cli = setup();
    await expect(cli.run("login", login(service))).rejects.toThrow(
      /Signed in as person@example\.com.*not an active member[^]*private window/,
    );
    expect(cli.session()).toBeNull();
  });

  it("keeps waiting through a short network or server failure", async () => {
    const service = await fake();
    service.tokenAnswers.push(
      [503, {}],
      [502, {}],
      granted("access", "refresh"),
    );
    const cli = setup();
    expect(await cli.run("login", login(service))).toBe(0);
    expect(cli.session()?.refreshToken).toBe("refresh");
  });

  it("gives up after repeated failures and says why", async () => {
    const service = await fake();
    for (let i = 0; i < 6; i++) service.tokenAnswers.push([503, {}]);
    const cli = setup();
    await expect(cli.run("login", login(service))).rejects.toThrow(
      /answered 503\. Check your network/,
    );
    expect(cli.session()).toBeNull();
  });

  it("reports a declined, expired or ended sign-in", async () => {
    const service = await fake();
    const cli = setup();
    service.tokenAnswers.push([400, { error: "access_denied" }]);
    await expect(cli.run("login", login(service))).rejects.toThrow(/declined/);
    // A refused sign-in stops waiting for Enter, so the command can exit.
    expect(cli.stopped()).toBe(1);
    service.tokenAnswers.push([400, { error: "expired_token" }]);
    await expect(cli.run("login", login(service))).rejects.toThrow(/expired/);
    cli.seed({ server: service.url, clientId: "c", refreshToken: "old" });
    await expect(cli.run("whoami")).rejects.toThrow(/sign-in has ended/);
  });

  it("forgets the token even when the server cannot be reached", async () => {
    const cli = setup();
    cli.seed({
      server: "http://127.0.0.1:1",
      clientId: "c",
      refreshToken: "r",
    });
    expect(await cli.run("logout")).toBe(0);
    expect(cli.session()).toBeNull();
    expect(cli.text()).toContain("did not confirm");
  });

  it("ends the session at the sign-in server", async () => {
    const service = await fake();
    const cli = setup();
    cli.seed({ server: service.url, clientId: "c", refreshToken: "r" });
    expect(await cli.run("logout")).toBe(0);
    expect(service.requests.at(-1)).toMatchObject({
      path: "/revoke",
      form: { token: "r", client_id: "c" },
    });
  });

  it("refuses to send anything to an unsafe or mismatched server", async () => {
    const service = await fake();
    const cli = setup();
    for (const server of [
      "http://example.test",
      "ftp://127.0.0.1",
      `${service.url}/path`,
    ])
      await expect(cli.run("login", ["--server", server])).rejects.toThrow(
        /https|origin/,
      );

    const metadata = "/.well-known/oauth-protected-resource/mcp";
    service.overrides[metadata] = [
      200,
      { resource: "https://other.test/mcp", authorization_servers: ["x"] },
    ];
    await expect(cli.run("login", login(service))).rejects.toThrow(
      /different resource/,
    );
    delete service.overrides[metadata];
    service.overrides["/.well-known/oauth-authorization-server"] = [
      200,
      {
        issuer: service.url,
        device_authorization_endpoint: "http://example.test/device",
        token_endpoint: `${service.url}/token`,
      },
    ];
    await expect(cli.run("login", login(service))).rejects.toThrow(/https/);
    expect(service.requests.some((entry) => entry.path === "/device")).toBe(
      false,
    );
  });

  it("never falls back to a file when the store is unavailable", async () => {
    const vault = sessionVault({
      getPassword: () => null,
      setPassword: () => {
        throw new Error("locked");
      },
      deletePassword: () => true,
    });
    // Refused before anyone is asked to approve a sign-in.
    await expect(
      runAccountCommand({
        command: "login",
        args: ["--server", "http://127.0.0.1:1"],
        output: { stdout: () => {}, stderr: () => {} },
        openVault: async () => vault,
      }),
    ).rejects.toThrow(/never writes tokens to a file/);
  });
});
