import { sitemapXml } from "../lib/seo.js";
import { text } from "../lib/respond.js";

export const GET = () => text(sitemapXml(), "application/xml");
