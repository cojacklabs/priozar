import { changelogMarkdown } from "../lib/changelog.js";
import { text } from "../lib/respond.js";

export const GET = () => text(changelogMarkdown());
