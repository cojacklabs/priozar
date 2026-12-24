import { readFrameworkEnv } from "@cojacklabs/priozar-protocol";

import type { CliOutput } from "../../apps/core-cli/src/router.js";
import {
  accountError,
  defaultNetwork,
  deviceSignIn,
  discover,
  refresh,
  requestAccount,
  revoke,
  type AccountNetwork,
} from "../account/oauth.js";
import { openSessionVault, type SessionVault } from "../account/vault.js";
import { EXIT_CODE, type ExitCode } from "../core/errors.js";

export interface AccountCommandOptions {
  command: "login" | "logout" | "whoami";
  args: readonly string[];
  output: CliOutput;
  env?: Readonly<Record<string, string | undefined>>;
  network?: AccountNetwork;
  openVault?: () => Promise<SessionVault>;
}

const FLAGS = {
  login: ["--server", "--client-id"],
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

export async function runAccountCommand({
  command,
  args,
  output,
  env = process.env,
  network = defaultNetwork,
  openVault = openSessionVault,
}: AccountCommandOptions): Promise<ExitCode> {
  const flags = parse(command, args);
  if (!flags) {
    output.stderr(`Run "priozar help ${command}" for usage.`);
    return EXIT_CODE.usage;
  }

  if (command === "login") {
    const server = flags.get("--server") ?? readFrameworkEnv("CLOUD_URL", env);
    const clientId =
      flags.get("--client-id") ?? readFrameworkEnv("CLOUD_CLIENT_ID", env);
    if (!server || !clientId) {
      output.stderr(
        "The hosted service is in preview. Give --server and --client-id, or set PRIOZAR_CLOUD_URL and PRIOZAR_CLOUD_CLIENT_ID.",
      );
      return EXIT_CODE.usage;
    }
    // Opened first, so nobody approves a sign-in that cannot be kept.
    const vault = await openVault();
    vault.probe();
    const service = await discover(network, server);
    const tokens = await deviceSignIn(network, service, clientId, (url, code) =>
      output.stdout(
        `Open ${url}\nand confirm the code ${code}\nApprove only if you started this sign-in.\nWaiting...`,
      ),
    );
    if (!tokens.refresh_token)
      throw accountError("The sign-in server gave no refresh token.");
    const session = {
      server: service.server.origin,
      clientId,
      refreshToken: tokens.refresh_token,
    };
    const account = await requestAccount(network, service, tokens.access_token);
    vault.set(session);
    output.stdout(
      `Signed in as ${account.subjectId} in organization ${account.organizationId}.`,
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
  const account = await requestAccount(network, service, tokens.access_token);
  output.stdout(
    flags.has("--json")
      ? JSON.stringify({ server: session.server, ...account }, null, 2)
      : `${account.subjectId} in organization ${account.organizationId} on ${session.server}`,
  );
  return EXIT_CODE.success;
}
