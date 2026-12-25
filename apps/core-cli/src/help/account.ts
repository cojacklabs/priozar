import type { HelpCommand } from "./types.js";

const STORE =
  "The sign-in is kept in the operating-system credential store. Priozar never writes tokens to a file.";

export const ACCOUNT_COMMANDS: readonly HelpCommand[] = [
  {
    name: "login",
    summary: "Sign in to the hosted service (preview)",
    group: "Projects and installation",
    description:
      "Signs this computer in to the hosted Priozar service by confirming a code in your browser. At a terminal, press Enter to open the page. Priozar works without an account, and the hosted service is a preview for invited people.",
    usage: ["priozar login [--server <url>]"],
    options: [
      {
        flag: "--server",
        value: "<url>",
        description:
          "Another service's origin. Defaults to PRIOZAR_CLOUD_URL, then https://mcp.priozar.sh.",
      },
    ],
    effects:
      "Contacts the service and its sign-in server, and stores one sign-in for this computer's user. Changes no project files.",
    notes: [
      STORE,
      "A sign-in proves who you are. It approves nothing.",
      "Shows your email address and account status, as the service reports them. The address is not stored.",
    ],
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
      "Asks the hosted service who this computer is signed in as: email address, account status and organization.",
    usage: ["priozar whoami [--json]"],
    options: [{ flag: "--json", description: "Print the result as JSON." }],
    effects:
      "Renews the stored sign-in and contacts the service. Changes no project files.",
    notes: ["Exit status is not zero when you are not signed in."],
  },
  {
    name: "cloud",
    summary: "Use hosted project memory (preview)",
    group: "Decisions and memory",
    description:
      "Links this project to the signed-in account, then lists, reads and proposes hosted memory. A proposal is never used until a person approves it in a browser. This is separate from priozar memory, which stays in the project.",
    usage: ["priozar cloud <link|list|show|propose|review>"],
    subcommands: [
      {
        name: "link",
        summary: "Link this folder to a hosted project",
        usage: "priozar cloud link [<name>]",
        arguments: [
          {
            name: "<name>",
            description: "The hosted project. Defaults to the folder name.",
            optional: true,
          },
        ],
        effects:
          "Creates the hosted project if needed and writes .priozar/cloud.json, which holds the name only.",
      },
      {
        name: "list",
        summary: "List hosted memory",
        usage: "priozar cloud list [--json]",
        options: [{ flag: "--json", description: "Print the result as JSON." }],
        effects: "Reads only.",
      },
      {
        name: "show",
        summary: "Print the approved version of one memory",
        usage: "priozar cloud show <memory-id> [--json]",
        arguments: [
          { name: "<memory-id>", description: "For example memory.rules." },
        ],
        options: [{ flag: "--json", description: "Print the result as JSON." }],
        effects: "Reads only. The service records that it was read.",
      },
      {
        name: "propose",
        summary: "Propose new content for one memory",
        usage:
          "priozar cloud propose <memory-id> (--content <text> | --file <path>) [--replace-pending]",
        arguments: [
          { name: "<memory-id>", description: "For example memory.rules." },
        ],
        options: [
          { flag: "--content", value: "<text>", description: "The content." },
          {
            flag: "--file",
            value: "<path>",
            description: "Read the content from a file.",
          },
          {
            flag: "--replace-pending",
            description: "Replace a change that is still waiting for review.",
          },
          {
            flag: "--agent",
            value: "<id>",
            description: "Name the proposing agent. Needs --session.",
          },
          {
            flag: "--session",
            value: "<id>",
            description: "The agent's session. Needs --agent.",
          },
        ],
        examples: ["priozar cloud propose memory.rules --file rules.md"],
        effects:
          "Sends the content to the service, which stores it encrypted as waiting for review.",
      },
      {
        name: "review",
        summary: "Get the page where a person approves or rejects",
        usage: "priozar cloud review <memory-id>",
        arguments: [
          { name: "<memory-id>", description: "For example memory.rules." },
        ],
        effects:
          "Prints a link. At a terminal, press Enter to open it. This command approves nothing: you sign in again in the browser and decide there.",
      },
    ],
    effects:
      "Contacts the hosted service and renews the stored sign-in. Only link writes a project file.",
    notes: ["Sign in first with priozar login.", STORE],
  },
];
