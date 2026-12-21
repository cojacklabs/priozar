import { agentsMarkdown } from "../lib/markdown.js";
import { text } from "../lib/respond.js";

export const GET = () => text(agentsMarkdown(), "text/plain; charset=utf-8");
