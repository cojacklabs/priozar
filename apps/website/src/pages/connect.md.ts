import { connectMarkdown } from "../lib/markdown.js";
import { text } from "../lib/respond.js";

export const GET = () => text(connectMarkdown());
