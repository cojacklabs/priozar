import { robotsText } from "../lib/seo.js";
import { text } from "../lib/respond.js";

export const GET = () => text(robotsText(), "text/plain");
