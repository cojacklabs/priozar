import rootPackage from "../../../../package.json";

export const SITE_URL = "https://priozar.sh";
/** A staging build sets MCP_PUBLIC_URL; production uses the default. */
export const MCP_URL: string =
  process.env["MCP_PUBLIC_URL"] || "https://mcp.priozar.sh/mcp";
export const REPO_URL = "https://github.com/cojacklabs/priozar";

/** The version published to npm as @cojacklabs/priozar. */
export const VERSION: string = rootPackage.version;

export const SETUP_COMMANDS: string[] = [
  "npm install -g @cojacklabs/priozar",
  'priozar attach "$PWD"',
  "priozar recap",
];
