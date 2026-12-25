import {
  readFrameworkEnv,
  type CloudAccount,
} from "@cojacklabs/priozar-protocol";

import type { CliOutput } from "../../apps/core-cli/src/router.js";
import {
  accountError,
  defaultNetwork,
  deviceSignIn,
  discover,
  refresh,
  requestAccount,
  requestClientId,
  revoke,
  signedInAs,
  type AccountNetwork,
} from "../account/oauth.js";
import { link, openOnEnter } from "../account/browser.js";
import { openSessionVault, type SessionVault } from "../account/vault.js";
import { EXIT_CODE, type ExitCode } from "../core/errors.js";

export interface AccountCommandOptions {
  command: "login" | "logout" | "whoami";
  args: readonly string[];
  output: CliOutput;
  env?: Readonly<Record<string, string | undefined>>;
  network?: AccountNetwork;
  openVault?: () => Promise<SessionVault>;
  offerBrowser?: (url: string) => (() => void) | null;
}

/** The hosted service, unless --server or PRIOZAR_CLOUD_URL names another. */
export const DEFAULT_SERVER = "https://mcp.priozar.sh";

const FLAGS = {
  login: ["--server"],
  logout: [],
  whoami: ["--json"],
} as const;

function parse(
  command: AccountCommandOptions["command"],
  args: readonly string[],
): Map<string, string> | null {
  const values = new Map<string, string>();
  const allowed: readonly string[] = FLAGS[command];
  for (let i = 0; i < args.length; i++) {
    const flag = args[i]!;
    if (!allowed.includes(flag) || values.has(flag)) return null;
    if (flag === "--json") values.set(flag, "true");
    else {
      const value = args[++i];
      if (!value || value.startsWith("--")) return null;
      values.set(flag, value);
    }
  }
  return values;
}

/** Account IDs are left to --json: they tell a person nothing. */
function describeAccount(
  host: string,
  { organizationId, status, email }: CloudAccount,
): string {
  return [
    `Signed in to ${host}`,
    ...(email ? [`Email: ${email}`] : []),
    ...(status ? [`Status: ${status}`] : []),
    organizationId.startsWith("ws-")
      ? "Workspace: your personal workspace"
      : `Organization: ${organizationId}`,
  ].join("\n");
}

export async function runAccountCommand({
  command,
  args,
  output,
  env = process.env,
  network = defaultNetwork,
  openVault = openSessionVault,
  offerBrowser = openOnEnter,
}: AccountCommandOptions): Promise<ExitCode> {
  const flags = parse(command, args);
  if (!flags) {
    output.stderr(`Run "priozar help ${command}" for usage.`);
    return EXIT_CODE.usage;
  }

  if (command === "login") {
    const server =
      flags.get("--server") ??
      readFrameworkEnv("CLOUD_URL", env) ??
      DEFAULT_SERVER;
    // Opened first, so nobody approves a sign-in that cannot be kept.
    const vault = await openVault();
    vault.probe();
    const service = await discover(network, server);
    const clientId = await requestClientId(network, service);
    let stopWaiting: (() => void) | null = null;
    let tokens;
    try {
      tokens = await deviceSignIn(network, service, clientId, (url, code) => {
        output.stdout(
          `Open ${link(url)}\nand confirm the code ${code}\nApprove only if you started this sign-in.`,
        );
        stopWaiting = offerBrowser(url);
        output.stdout(
          stopWaiting
            ? "Press Enter to open it in your browser. Waiting..."
            : "Waiting...",
        );
      });
    } finally {
      (stopWaiting as (() => void) | null)?.();
    }
    if (!tokens.refresh_token)
      throw accountError("The sign-in server gave no refresh token.");
    const session = {
      server: service.server.origin,
      clientId,
      refreshToken: tokens.refresh_token,
    };
    const account = await requestAccount(network, service, tokens);
    vault.set(session);
    output.stdout(
      `${describeAccount(service.server.host, { email: signedInAs(tokens), ...account })}\nNext: run priozar cloud link in your project folder.`,
    );
    return EXIT_CODE.success;
  }

  const vault = await openVault();
  const session = vault.get();
  if (!session) {
    output.stderr("Not signed in. Run priozar login.");
    return command === "logout" ? EXIT_CODE.success : EXIT_CODE.invalidState;
  }

  if (command === "logout") {
    // Forgotten first: signing out must work with the service unreachable.
    vault.delete();
    let revoked = false;
    try {
      const service = await discover(network, session.server);
      revoked = await revoke(
        network,
        service,
        session.clientId,
        session.refreshToken,
      );
    } catch {
      revoked = false;
    }
    output.stdout(
      revoked
        ? "Signed out."
        : "Signed out on this computer. The sign-in server did not confirm that the session ended.",
    );
    return EXIT_CODE.success;
  }

  const service = await discover(network, session.server);
  const tokens = await refresh(
    network,
    service,
    session.clientId,
    session.refreshToken,
  );
  // Saved before anything else can fail: the old token may no longer work.
  if (tokens.refresh_token)
    vault.set({ ...session, refreshToken: tokens.refresh_token });
  const account = await requestAccount(network, service, tokens);
  output.stdout(
    flags.has("--json")
      ? JSON.stringify({ server: session.server, ...account }, null, 2)
      : describeAccount(service.server.host, {
          email: signedInAs(tokens),
          ...account,
        }),
  );
  return EXIT_CODE.success;
}
