import { text } from "../lib/respond.js";
import { upgradeMarkdown } from "../lib/upgrade.js";

export const GET = () => text(upgradeMarkdown());
