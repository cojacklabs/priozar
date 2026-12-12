import { MCP_URL } from "./site.js";

export interface Client {
  id: "claude" | "chatgpt" | "antigravity" | "grok-build";
  name: string;
  settings: {
    label: string;
    code: string;
    language: "text" | "bash" | "json";
  }[];
  steps: string[];
  limits: string[];
  source: string;
  checked: string;
}

/** Vendor documentation claims; see the client requirements research. */
export const CLIENTS: readonly Client[] = [
  {
    id: "claude",
    name: "Claude",
    settings: [
      {
        label: "claude.ai and Claude Desktop: connector address",
        code: MCP_URL,
        language: "text",
      },
      {
        label: "Claude Code",
        code: `claude mcp add --transport http priozar ${MCP_URL}`,
        language: "bash",
      },
    ],
    steps: [
      "In claude.ai or Claude Desktop, add a custom connector and paste the address. No sign-in is needed.",
      "In Claude Code, run the command, then check the connection with /mcp.",
    ],
    limits: [
      "Custom connectors are documented for Free (one connector), Pro, Max, Ultra, Team and Enterprise plans.",
    ],
    source: "https://support.claude.com/en/articles/11175166-custom-connectors",
    checked: "2026-12-12",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    settings: [{ label: "Server address", code: MCP_URL, language: "text" }],
    steps: [
      "On ChatGPT web, open Settings and add a custom MCP server.",
      "Choose No authentication and paste the address.",
    ],
    limits: [
      "Custom MCP connections are documented for Business and Enterprise/Edu workspaces on ChatGPT web. ChatGPT mobile is not supported.",
      "OpenAI does not say whether Plus or Pro accounts can add custom servers.",
      "In Business workspaces, admins and owners create and publish connections.",
    ],
    source:
      "https://help.openai.com/en/articles/12584461-developer-mode-and-mcp-connectors",
    checked: "2026-12-12",
  },
  {
    id: "antigravity",
    name: "Antigravity",
    settings: [
      {
        label: "mcp_config.json",
        code: JSON.stringify(
          { mcpServers: { priozar: { serverUrl: MCP_URL } } },
          null,
          2,
        ),
        language: "json",
      },
    ],
    steps: [
      "Add this to ~/.gemini/config/mcp_config.json, or to .agents/mcp_config.json for one workspace.",
      "Use the serverUrl field. Antigravity's documentation is inconsistent about the older url field.",
    ],
    limits: ["Tool calls time out after 3 minutes by default."],
    source: "https://antigravity.google/docs/mcp",
    checked: "2026-12-12",
  },
  {
    id: "grok-build",
    name: "Grok Build",
    settings: [
      {
        label: "Terminal",
        code: `grok mcp add --transport http priozar ${MCP_URL}`,
        language: "bash",
      },
    ],
    steps: [
      "Run the command in your terminal.",
      "Check the connection with grok mcp list or grok mcp doctor.",
    ],
    limits: [
      "These settings are for Grok Build. The xAI API configures remote MCP servers differently.",
    ],
    source: "https://docs.x.ai/build/features/mcp-servers",
    checked: "2026-12-12",
  },
];
