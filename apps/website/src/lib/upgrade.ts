import { collectUpgrade } from "../../../../src/changelog/upgrade.ts";
import { RELEASES } from "./changelog.ts";
import { SITE_URL, VERSION } from "../data/site.js";

const LABEL = {
  required: "Required",
  recommended: "Recommended",
  none: "None",
} as const;

/** The upgrade guide as Markdown, for agents and the .md route. */
export function upgradeMarkdown(): string {
  const steps = collectUpgrade(RELEASES, VERSION, "0.0.0").reverse();
  return [
    "# Upgrading Priozar (for AI agents)",
    `The latest release is ${VERSION}. To see what applies to a project, run \`priozar upgrade --from <version the project was last on>\`. With the MCP server, call \`get_upgrade_guide\` with the same version. Without a version it shows only the latest release.`,
    "## Rules",
    [
      "- **Required** actions change the project. Ask the user before running one.",
      "- **Recommended** actions are worth doing. Offer them, and do not run them unprompted.",
      "- **None** means nothing to do for that release.",
      "- Updating the installed CLI (`npm install --global @cojacklabs/priozar`) is separate from these actions. `priozar upgrade` only lists them and never runs them.",
    ].join("\n"),
    "## Releases",
    ...steps.flatMap((step) => [
      `### ${step.version}${step.date ? ` (${step.date})` : ""}`,
      step.actions.length === 0
        ? "- None: no upgrade notes."
        : step.actions
            .map((action) => `- **${LABEL[action.level]}:** ${action.text}`)
            .join("\n"),
    ]),
    `Full release notes: ${SITE_URL}/changelog.md`,
    "",
  ].join("\n\n");
}
