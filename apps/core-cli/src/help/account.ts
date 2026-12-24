import type { HelpCommand } from "./types.js";

const STORE =
  "The sign-in is kept in the operating-system credential store. Priozar never writes tokens to a file.";

export const ACCOUNT_COMMANDS: readonly HelpCommand[] = [
  {
    name: "login",
    summary: "Sign in to the hosted service (preview)",
    group: "Projects and installation",
    description:
      "Signs this computer in to a hosted Priozar service by confirming a code in your browser. Priozar works without an account: only run this if you were given a server and a client ID.",
    usage: ["priozar login [--server <url>] [--client-id <id>]"],
    options: [
      {
        flag: "--server",
        value: "<url>",
        description: "The service origin. Defaults to PRIOZAR_CLOUD_URL.",
      },
      {
        flag: "--client-id",
        value: "<id>",
        description:
          "The public sign-in client ID. Defaults to PRIOZAR_CLOUD_CLIENT_ID.",
      },
    ],
    effects:
      "Contacts the service and its sign-in server, and stores one sign-in for this computer's user. Changes no project files.",
    notes: [STORE, "A sign-in proves who you are. It approves nothing."],
  },
  {
    name: "logout",
    summary: "Sign out of the hosted service",
    group: "Projects and installation",
    description:
      "Removes the stored sign-in, then asks the sign-in server to end the session where it supports that.",
    usage: ["priozar logout"],
    effects: "Removes the stored sign-in. Changes no project files.",
    notes: [STORE],
  },
  {
    name: "whoami",
    summary: "Show the signed-in account",
    group: "Projects and installation",
    description:
      "Asks the hosted service who this computer is signed in as, and in which organization.",
    usage: ["priozar whoami [--json]"],
    options: [{ flag: "--json", description: "Print the result as JSON." }],
    effects:
      "Renews the stored sign-in and contacts the service. Changes no project files.",
    notes: ["Exit status is not zero when you are not signed in."],
  },
];
