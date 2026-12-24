import { LOCAL_MCP_COMMAND, MCP_URL } from "./site.js";

const [command, ...args] = LOCAL_MCP_COMMAND.split(" ");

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
        label: "Claude Code: no install, tracks your project",
        code: `claude mcp add priozar -- ${LOCAL_MCP_COMMAND}`,
        language: "bash",
      },
      {
        label:
          "claude.ai and Claude Desktop connector: framework help only, tracks nothing",
        code: MCP_URL,
        language: "text",
      },
      {
        label: "Claude Code: framework help only, tracks nothing",
        code: `claude mcp add --transport http priozar ${MCP_URL}`,
        language: "bash",
      },
    ],
    steps: [
      "For Claude chat, open Connectors → Add → Custom → Web and paste the address. The public tools need no sign-in.",
      "In Claude Code, run the local command in your project folder, then check the connection with /mcp.",
      "Use the hosted address where nothing can run on your machine. It only answers questions and checks files you give it.",
    ],
    limits: [
      "Custom connectors are documented for Free (one connector), Pro, Max, Ultra, Team and Enterprise plans.",
    ],
    source:
      "https://support.claude.com/en/articles/11176164-use-connectors-to-extend-claude-s-capabilities",
    checked: "2026-12-20",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    settings: [
      {
        label: "Server address: framework help only, tracks nothing",
        code: MCP_URL,
        language: "text",
      },
    ],
    steps: [
      "On ChatGPT web, open Plugins → + → Add custom MCP server.",
      "Paste the address, select No authentication and review the warning before creating the plugin.",
    ],
    limits: [
      "Custom MCP connections are documented for Business and Enterprise/Edu workspaces on ChatGPT web. ChatGPT mobile is not supported.",
      "OpenAI does not say whether Plus or Pro accounts can add custom servers.",
      "In Business workspaces, admins and owners create and publish connections.",
    ],
    source:
      "https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt",
    checked: "2026-12-20",
  },
  {
    id: "antigravity",
    name: "Antigravity",
    settings: [
      {
        label: "mcp_config.json: no install, tracks your project",
        code: JSON.stringify(
          {
            mcpServers: {
              priozar: {
                command,
                args: [...args, "--project", "/path/to/your/project"],
              },
            },
          },
          null,
          2,
        ),
        language: "json",
      },
      {
        label: "mcp_config.json: framework help only, tracks nothing",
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
      "For the local server, replace /path/to/your/project with your project folder.",
      "For the hosted server, use the serverUrl field. Antigravity's documentation is inconsistent about the older url field.",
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
        label: "Terminal: no install, tracks your project",
        code: `grok mcp add priozar -- ${LOCAL_MCP_COMMAND}`,
        language: "bash",
      },
      {
        label: "Terminal: framework help only, tracks nothing",
        code: `grok mcp add --transport http priozar ${MCP_URL}`,
        language: "bash",
      },
    ],
    steps: [
      "Run the local command in your project folder, or the hosted one where nothing can run on your machine.",
      "Check the connection with grok mcp list or grok mcp doctor.",
    ],
    limits: [
      "These settings are for Grok Build. The xAI API configures remote MCP servers differently.",
    ],
    source: "https://docs.x.ai/build/features/mcp-servers",
    checked: "2026-12-12",
  },
];
